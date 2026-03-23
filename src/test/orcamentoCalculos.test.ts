import { describe, it, expect } from 'vitest';
import { calcularResumoOrcamento } from '@/utils/orcamentoCalculos';

describe('calcularResumoOrcamento', () => {
  const itens = [
    { id: '1', ambiente: 'Cozinha', nome: 'MDF', categoria: 'Chapas', descricaoItem: '', quantidade: 2, custo: 100, descricaoAmbiente: '' },
    { id: '2', ambiente: 'Sala', nome: 'Puxador', categoria: 'Ferragens', descricaoItem: '', quantidade: 1, custo: 50, descricaoAmbiente: '' },
  ];

  it('calcula totais sem desconto', () => {
    const result = calcularResumoOrcamento({
      itens,
      percEmpresa: 20,
      percMarceneiro: 10,
      percVendedor: 5,
      percDesconto: 0,
    });

    expect(result.totalMaterial).toBe(150);
    expect(result.totalEmpresa).toBe(30);
    expect(result.totalMarceneiro).toBe(18);
    expect(result.totalVendedor).toBeCloseTo(9.9, 5);
    expect(result.subtotal).toBeCloseTo(207.9, 5);
    expect(result.valorDesconto).toBe(0);
    expect(result.totalFinal).toBeCloseTo(207.9, 5);
  });

  it('aplica desconto no subtotal', () => {
    const result = calcularResumoOrcamento({
      itens,
      percEmpresa: 20,
      percMarceneiro: 10,
      percVendedor: 5,
      percDesconto: 10,
    });

    expect(result.subtotal).toBeCloseTo(207.9, 5);
    expect(result.valorDesconto).toBeCloseTo(20.79, 5);
    expect(result.totalFinal).toBeCloseTo(187.11, 5);
  });
});
