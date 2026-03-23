import { ItemOrcamento } from '@/types/comstilo';

interface CalculoOrcamentoInput {
  itens: ItemOrcamento[];
  percEmpresa: number;
  percMarceneiro: number;
  percVendedor: number;
  percDesconto: number;
}

export interface CalculoOrcamentoOutput {
  totalMaterial: number;
  totalEmpresa: number;
  totalMarceneiro: number;
  totalVendedor: number;
  subtotal: number;
  valorDesconto: number;
  totalFinal: number;
  acrescimosTotais: number;
}

export function calcularResumoOrcamento({
  itens,
  percEmpresa,
  percMarceneiro,
  percVendedor,
  percDesconto,
}: CalculoOrcamentoInput): CalculoOrcamentoOutput {
  const totalMaterial = itens.reduce((sum, i) => sum + i.custo, 0);
  const totalEmpresa = totalMaterial * (percEmpresa / 100);
  const baseMarceneiro = totalMaterial + totalEmpresa;
  const totalMarceneiro = baseMarceneiro * (percMarceneiro / 100);
  const baseVendedor = totalMaterial + totalEmpresa + totalMarceneiro;
  const totalVendedor = baseVendedor * (percVendedor / 100);
  const subtotal = totalMaterial + totalEmpresa + totalMarceneiro + totalVendedor;
  const valorDesconto = subtotal * (percDesconto / 100);
  const totalFinal = subtotal - valorDesconto;

  return {
    totalMaterial,
    totalEmpresa,
    totalMarceneiro,
    totalVendedor,
    subtotal,
    valorDesconto,
    totalFinal,
    acrescimosTotais: totalEmpresa + totalMarceneiro + totalVendedor,
  };
}
