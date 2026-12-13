import { NextResponse } from 'next/server';
import { getOfficialEmployeesDb, saveOfficialEmployeesDb } from '@/lib/dbClient';
import { ArmeyOfficialEmployee, INITIAL_OFFICIAL_EMPLOYEES } from '@/lib/officialEmployeesData';
import { checkServerAuth, sanitizeEmployeeForClient } from '@/lib/serverAuthGuard';
import { revokeSessionsForEmployee } from '@/lib/authSessionStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = checkServerAuth(request);

    // 1. BLOKIR TOTAL jika diakses langsung dari URL peramban atau tanpa otentikasi
    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        {
          success: false,
          error: 'UNAUTHORIZED_ACCESS',
          message: 'Akses Ditolak: Endpoint API Data Karyawan dilindungi oleh protokol keamanan ARMEY CUSTOM ERP. Informasi kredensial dan gaji tidak dapat diakses secara publik.',
        },
        { status: 401 }
      );
    }

    const employees = getOfficialEmployeesDb();

    // 2. Berikan data karyawan ke aplikasi ERP terotentikasi untuk manajemen HRD & Penggajian
    // SENSOR TOTAL: Password tidak boleh pernah dikirimkan ke sisi browser/klien
    const sanitizedEmployees = employees.map((emp) => {
      const copy: any = { ...emp };
      delete copy.password;
      return copy;
    });

    return NextResponse.json({
      success: true,
      data: sanitizedEmployees,
      count: sanitizedEmployees.length,
      timestamp: Date.now(),
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      }
    });
  } catch (error: any) {
    console.error('[API Employees GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data karyawan dari server', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = checkServerAuth(request);

    // Proteksi: Blokir jika direct browser atau tidak terotentikasi
    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Anda tidak memiliki izin untuk mengubah data karyawan.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    let employeesToSave: ArmeyOfficialEmployee[] = [];
    const current = getOfficialEmployeesDb();

    if (body && body.overrideAll && Array.isArray(body.employees)) {
      employeesToSave = body.employees;
    } else if (Array.isArray(body)) {
      employeesToSave = body;
    } else if (body && Array.isArray(body.employees)) {
      // Smart Merge di Server: Jangan hilangkan karyawan yang sudah ada
      const incoming: ArmeyOfficialEmployee[] = body.employees;
      const map = new Map<string, ArmeyOfficialEmployee>();
      current.forEach((e) => map.set(e.id, e));
      incoming.forEach((e) => map.set(e.id, { ...(map.get(e.id) || {}), ...e }));
      employeesToSave = Array.from(map.values());
    } else if (body && body.employee) {
      const existingIdx = current.findIndex((e) => e.id === body.employee.id);
      if (existingIdx >= 0) {
        current[existingIdx] = { ...current[existingIdx], ...body.employee };
      } else {
        current.unshift(body.employee);
      }
      employeesToSave = current;
    } else if (body && body.id) {
      // Format langsung update single employee { id, ... }
      const existingIdx = current.findIndex((e) => e.id === body.id);
      if (existingIdx >= 0) {
        current[existingIdx] = { ...current[existingIdx], ...body };
        employeesToSave = current;
      }
    }

    if (employeesToSave.length === 0) {
      employeesToSave = current;
    }

    // Pastikan akun Master Owner tidak hilang agar tidak terkunci
    const hasOwner = employeesToSave.some((e) => e.division === 'owner');
    if (!hasOwner) {
      employeesToSave = [INITIAL_OFFICIAL_EMPLOYEES[0], ...employeesToSave];
    }

    // Simpan ke database disk server secara persisten (tetap menjaga password yang sudah ada)
    saveOfficialEmployeesDb(employeesToSave);
    const refreshed = getOfficialEmployeesDb().map((emp) => {
      const copy: any = { ...emp };
      delete copy.password;
      return copy;
    });

    return NextResponse.json({
      success: true,
      message: 'Data karyawan dan kata sandi berhasil disimpan permanen di server',
      data: refreshed,
      count: refreshed.length,
      timestamp: Date.now(),
    });
  } catch (error: any) {
    console.error('[API Employees POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan data karyawan ke server', error: error?.message },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const auth = checkServerAuth(request);
    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Anda tidak memiliki izin untuk mengubah data karyawan.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const current = getOfficialEmployeesDb();
    const empId = body.id || (body.employee && body.employee.id);

    if (empId) {
      const idx = current.findIndex((e) => e.id === empId);
      if (idx >= 0) {
        current[idx] = { ...current[idx], ...body, ...(body.employee || {}) };
        saveOfficialEmployeesDb(current);
        const safeEmp: any = { ...current[idx] };
        delete safeEmp.password;
        return NextResponse.json({
          success: true,
          message: 'Data karyawan dan kata sandi berhasil diperbarui',
          data: safeEmp,
        });
      }
    }

    // Fallback: simpan seluruh data
    return POST(new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(body),
    }));
  } catch (err: any) {
    console.error('[API Employees PUT] Error:', err);
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui data karyawan', error: err?.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = checkServerAuth(request);

    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Anda tidak memiliki izin untuk mengelola data staf.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const empId = searchParams.get('id');

    if (empId) {
      const current = getOfficialEmployeesDb();
      const target = current.find((e) => e.id === empId);

      if (target && target.division === 'owner') {
        return NextResponse.json(
          { success: false, message: 'Akun Direktur Utama / Owner tidak dapat dihapus demi keamanan sistem.' },
          { status: 400 }
        );
      }

      const updated = current.filter((e) => e.id !== empId);
      saveOfficialEmployeesDb(updated);
      if (target) revokeSessionsForEmployee(target.id);

      return NextResponse.json({
        success: true,
        message: `Karyawan "${target?.fullName || empId}" berhasil dihapus.`,
        data: updated.map((emp) => sanitizeEmployeeForClient(emp)),
      });
    }

    // Proteksi ketat: Hanya Direktur / Owner yang boleh mereset data karyawan secara massal
    if (!auth.isOwnerOrHrd) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Hanya Direktur / Owner yang memiliki hak untuk mereset data karyawan.' },
        { status: 403 }
      );
    }

    // Reset data karyawan ke fresh (hanya master owner)
    saveOfficialEmployeesDb(INITIAL_OFFICIAL_EMPLOYEES);
    return NextResponse.json({
      success: true,
      message: 'Data karyawan berhasil di-reset ke akun master owner',
      data: INITIAL_OFFICIAL_EMPLOYEES.map((emp) => sanitizeEmployeeForClient(emp)),
      count: INITIAL_OFFICIAL_EMPLOYEES.length,
      timestamp: Date.now(),
    });
  } catch (error: any) {
    console.error('[API Employees DELETE] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mereset data karyawan', error: error?.message },
      { status: 500 }
    );
  }
}
