import { NextResponse } from 'next/server';
import { getRolesDb, saveRolesDb, saveSingleRoleDb, deleteRoleDb } from '@/lib/dbClient';
import { checkServerAuth } from '@/lib/serverAuthGuard';
import { RolePermissionConfig, DEFAULT_ROLES } from '@/lib/rolePermissionService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = checkServerAuth(request);

    // Proteksi: Blokir direct browser access tanpa otentikasi
    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        {
          success: false,
          error: 'UNAUTHORIZED_ACCESS',
          message: 'Akses Ditolak: Endpoint API Manajemen Role ARMEY ERP dilindungi oleh protokol keamanan internal.',
        },
        { status: 401 }
      );
    }

    const roles = getRolesDb();

    return NextResponse.json(
      {
        success: true,
        data: roles,
        count: roles.length,
        timestamp: Date.now(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Pragma': 'no-cache',
        },
      }
    );
  } catch (error: any) {
    console.error('[API Roles GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data role dari server', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = checkServerAuth(request);

    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Anda tidak memiliki izin untuk mengonfigurasi role.' },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (Array.isArray(body)) {
      const saved = saveRolesDb(body as RolePermissionConfig[]);
      return NextResponse.json({
        success: true,
        message: 'Daftar role berhasil diperbarui secara massal',
        data: saved,
      });
    }

    if (body && typeof body === 'object') {
      const role = body as RolePermissionConfig;
      if (!role.name || !role.name.trim()) {
        return NextResponse.json(
          { success: false, message: 'Nama role wajib diisi.' },
          { status: 400 }
        );
      }

      const savedRole = saveSingleRoleDb(role);
      return NextResponse.json({
        success: true,
        message: `Role "${savedRole.name}" berhasil disimpan.`,
        data: savedRole,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Format data payload role tidak valid.' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('[API Roles POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan data role', error: error?.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = checkServerAuth(request);

    if (auth.isDirectBrowserAccess || !auth.isAuthenticated) {
      return NextResponse.json(
        { success: false, message: 'Akses Ditolak: Anda tidak memiliki izin untuk menghapus role.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const roleId = searchParams.get('id');

    if (!roleId) {
      return NextResponse.json(
        { success: false, message: 'Parameter id role wajib disertakan.' },
        { status: 400 }
      );
    }

    const success = deleteRoleDb(roleId);
    if (!success) {
      return NextResponse.json(
        { success: false, message: 'Role sistem Owner tidak dapat dihapus.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Role berhasil dihapus dari sistem.',
      data: getRolesDb(),
    });
  } catch (error: any) {
    console.error('[API Roles DELETE] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menghapus role dari server', error: error?.message },
      { status: 500 }
    );
  }
}
