import { ProductionFlowType, WorkflowStage } from './types';

export const DEFAULT_PRODUCTION_FLOW: ProductionFlowType = 'CUTTING_TO_APPLICATION';

export interface ProductionFlowOptionMeta {
  value: ProductionFlowType;
  label: string;
  shortLabel: string;
  description: string;
  sequenceText: string;
}

export const PRODUCTION_FLOW_OPTIONS: ProductionFlowOptionMeta[] = [
  {
    value: 'CUTTING_TO_APPLICATION',
    label: 'Potong → Sablon / Bordir → Jahit',
    shortLabel: 'Potong → Sablon/Bordir → Jahit',
    description: 'Potongan kain disablon/dibordir terlebih dahulu sebelum dirakit oleh penjahit.',
    sequenceText: 'Cutting → Sablon/Bordir → Jahit → QC & Packing',
  },
  {
    value: 'CUTTING_TO_SEWING',
    label: 'Potong → Jahit → Sablon / Bordir → QC & Packing',
    shortLabel: 'Potong → Jahit → Sablon → Packing',
    description: 'Potongan kain langsung dirakit/dijahit terlebih dahulu, kemudian disablon/dibordir, lalu diteruskan ke QC & Packing.',
    sequenceText: 'Cutting → Jahit → Sablon/Bordir → QC & Packing',
  },
];

export function resolveProductionFlow(order?: { productionFlow?: ProductionFlowType | string | null } | null): ProductionFlowType {
  if (order?.productionFlow === 'CUTTING_TO_SEWING') {
    return 'CUTTING_TO_SEWING';
  }
  return 'CUTTING_TO_APPLICATION';
}

export function getProductionFlowMeta(flow?: ProductionFlowType | string | null): ProductionFlowOptionMeta {
  const resolved = flow === 'CUTTING_TO_SEWING' ? 'CUTTING_TO_SEWING' : 'CUTTING_TO_APPLICATION';
  return PRODUCTION_FLOW_OPTIONS.find((opt) => opt.value === resolved) || PRODUCTION_FLOW_OPTIONS[0];
}

/**
 * Cek apakah pesanan membutuhkan tahap Sablon/Bordir (APPLICATION).
 * Mengembalikan false hanya jika eksplisit polos / tanpa aplikasi dan tidak ada designPlacements aktif.
 */
export function orderNeedsApplicationStage(order?: {
  applicationType?: string;
  designPlacements?: Record<string, { enabled?: boolean } | undefined>;
} | null): boolean {
  if (!order) return true;
  const appText = (order.applicationType || '').toLowerCase().trim();
  const hasEnabledPlacement = order.designPlacements
    ? Object.values(order.designPlacements).some((p) => Boolean(p && p.enabled))
    : false;
  if (hasEnabledPlacement) return true;
  if (!appText) return true;
  if (/^(polos|tanpa\s*(sablon|bordir|aplikasi)|none|-)$/i.test(appText)) {
    return false;
  }
  return true;
}

/**
 * Mengembalikan daftar urutan WorkflowStage resmi sesuai productionFlow order.
 */
export function getStageOrderForOrder(order?: { productionFlow?: ProductionFlowType | string | null } | null): WorkflowStage[] {
  const flow = resolveProductionFlow(order);
  if (flow === 'CUTTING_TO_SEWING') {
    return [
      'WAITING_DP',
      'WAITING_DESIGN',
      'WAITING_APPROVAL',
      'WAITING_PURCHASING',
      'CUTTING',
      'SEWING',
      'APPLICATION',
      'QC_PACKING',
      'WAITING_FINAL_PAYMENT',
      'WAITING_SHIPPING',
      'COMPLETED',
    ];
  }
  return [
    'WAITING_DP',
    'WAITING_DESIGN',
    'WAITING_APPROVAL',
    'WAITING_PURCHASING',
    'CUTTING',
    'APPLICATION',
    'SEWING',
    'QC_PACKING',
    'WAITING_FINAL_PAYMENT',
    'WAITING_SHIPPING',
    'COMPLETED',
  ];
}

/**
 * Mengembalikan map indeks urutan tahap untuk order tertentu.
 */
export function getStageOrderMapForOrder(order?: { productionFlow?: ProductionFlowType | string | null } | null): Record<string, number> {
  const list = getStageOrderForOrder(order);
  const map: Record<string, number> = {};
  list.forEach((stage, idx) => {
    map[stage] = idx;
  });
  return map;
}

/**
 * Mengembalikan indeks numerik tahap produksi sesuai productionFlow order.
 */
export function getStageIndexForOrder(
  order?: { productionFlow?: ProductionFlowType | string | null } | null,
  stage?: string | null
): number {
  if (!stage) return -1;
  const map = getStageOrderMapForOrder(order);
  return map[stage] ?? -1;
}

/**
 * Menentukan target tahap berikutnya secara dinamis untuk tahap CUTTING, SEWING, APPLICATION.
 */
export function getNextProductionStageInfo(
  order: {
    productionFlow?: ProductionFlowType | string | null;
    applicationType?: string;
    designPlacements?: Record<string, { enabled?: boolean } | undefined>;
  } | null | undefined,
  currentStage: WorkflowStage
): {
  nextKey: WorkflowStage | null;
  nextDeptName: string;
  actionLabel: string;
  nextNotice: string;
} | null {
  const flow = resolveProductionFlow(order);

  if (currentStage === 'CUTTING') {
    if (flow === 'CUTTING_TO_SEWING') {
      return {
        nextKey: 'SEWING',
        nextDeptName: 'Produksi (Operator Jahit)',
        actionLabel: 'Selesai Potong Kain → Langsung Oper ke Operator Jahit',
        nextNotice: 'Potongan kain selesai (Alur Potong → Jahit). Tugas langsung masuk ke Operator Jahit untuk perakitan pakaian.',
      };
    }
    return {
      nextKey: 'APPLICATION',
      nextDeptName: 'Produksi (Sablon/Bordir)',
      actionLabel: 'Selesai Potong Kain → Oper ke Sablon / Bordir',
      nextNotice: 'Tugas masuk ke Bagian Sablon/Bordir: Cetak grafis pakaian sesuai titik penempatan pada lembar SPK & mockup.',
    };
  }

  if (currentStage === 'SEWING') {
    if (flow === 'CUTTING_TO_SEWING') {
      return {
        nextKey: 'APPLICATION',
        nextDeptName: 'Produksi (Sablon/Bordir)',
        actionLabel: 'Pakaian Selesai Dijahit → Oper ke Sablon / Bordir',
        nextNotice: 'Pakaian selesai dijahit (Alur Cutting → Jahit → Sablon/Bordir → Packing). Tugas masuk ke Bagian Sablon/Bordir sesuai titik desain pada SPK.',
      };
    }
    return {
      nextKey: 'QC_PACKING',
      nextDeptName: 'Produksi (QC & Finishing)',
      actionLabel: 'Pakaian Selesai Dijahit → Oper ke QC & Finishing',
      nextNotice: 'Tugas masuk ke Tim QC & Finishing: Cek kerapian jahitan, buang sisa benang, steam uap suhu tinggi & packing polybag.',
    };
  }

  if (currentStage === 'APPLICATION') {
    if (flow === 'CUTTING_TO_SEWING') {
      return {
        nextKey: 'QC_PACKING',
        nextDeptName: 'Produksi (QC & Finishing)',
        actionLabel: 'Sablon / Bordir Selesai → Oper ke QC & Finishing',
        nextNotice: 'Aplikasi sablon/bordir pada pakaian jadi selesai. Tugas masuk ke Tim QC & Finishing untuk pengecekan akhir & packing.',
      };
    }
    return {
      nextKey: 'SEWING',
      nextDeptName: 'Produksi (Operator Jahit)',
      actionLabel: 'Grafis Selesai → Oper ke Operator Jahit',
      nextNotice: 'Tugas masuk ke Operator Jahit: Rakit potongan kain dan jahit menjadi pakaian utuh siap pakai.',
    };
  }

  return null;
}
