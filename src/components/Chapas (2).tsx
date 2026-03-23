import { useState } from 'react';
import { ChapasData, Peca } from '@/types/comstilo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Download, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

interface ChapasProps {
  chapas: ChapasData;
  setChapas: (fn: (prev: ChapasData) => ChapasData) => void;
}

export function Chapas({ chapas, setChapas }: ChapasProps) {
  const parseDecimal = (val: string) => parseFloat(val.replace(',', '.')) || 0;

  const areaChapa = (chapas.altura / 100) * (chapas.largura / 100);

  const pecasComArea = chapas.pecas.map(p => {
    const areaPeca = (p.altura / 100) * (p.largura / 100);
    return { ...p, areaPeca, areaTotal: areaPeca * p.quantidade };
  });

  const areaTotalPecas = pecasComArea.reduce((sum, p) => sum + p.areaTotal, 0);
  const chapasNecessarias = areaChapa > 0 ? Math.ceil(areaTotalPecas / areaChapa) : 0;
  const sobra = (chapasNecessarias * areaChapa) - areaTotalPecas;
  const aproveitamento = areaTotalPecas > 0 ? (areaTotalPecas / (chapasNecessarias * areaChapa) * 100) : 0;

  const addPeca = () => {
    setChapas(prev => ({
      ...prev,
      pecas: [...prev.pecas, { quantidade: 1, altura: 60, largura: 40 }],
    }));
  };

  const updatePeca = (idx: number, field: keyof Peca, value: string) => {
    const num = parseDecimal(value);
    setChapas(prev => ({
      ...prev,
      pecas: prev.pecas.map((p, i) => i === idx ? { ...p, [field]: num } : p),
    }));
  };

  const removePeca = (idx: number) => {
    setChapas(prev => ({
      ...prev,
      pecas: prev.pecas.filter((_, i) => i !== idx),
    }));
  };

  const limparPecas = () => {
    setChapas(prev => ({ ...prev, pecas: [] }));
    toast.success('Peças limpas');
  };

  const exportar = () => {
    const texto = `CÁLCULO DE CHAPAS\n=================\nChapa: ${chapas.altura}cm x ${chapas.largura}cm (${areaChapa.toFixed(2)}m²)\n\nPEÇAS:\n${pecasComArea.map((p, i) => `${i + 1}. ${p.quantidade}x ${p.altura}cm x ${p.largura}cm = ${p.areaTotal.toFixed(2)}m²`).join('\n')}\n\nRESUMO:\nÁrea Total: ${areaTotalPecas.toFixed(2)}m²\nChapas: ${chapasNecessarias}\nSobra: ${sobra.toFixed(2)}m²\nAproveitamento: ${aproveitamento.toFixed(1)}%`;
    const blob = new Blob([texto], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calc_chapas_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    toast.success('Exportado!');
  };

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">
        📐 Chapas - Cálculo de Aproveitamento
      </h2>

      {/* Dimensões da chapa */}
      <div className="bg-card rounded-xl p-5 shadow-card border border-border mb-4">
        <h3 className="font-semibold text-sm mb-1">Dimensões da Chapa (cm)</h3>
        <p className="text-xs text-muted-foreground italic mb-3">Use ponto ou vírgula como separador decimal</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold">Altura (cm)</label>
            <div className="flex items-center gap-2">
              <Input
                value={chapas.altura}
                onChange={e => setChapas(prev => ({ ...prev, altura: parseDecimal(e.target.value) }))}
                placeholder="275"
              />
              <span className="text-sm font-semibold text-muted-foreground">cm</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold">Largura (cm)</label>
            <div className="flex items-center gap-2">
              <Input
                value={chapas.largura}
                onChange={e => setChapas(prev => ({ ...prev, largura: parseDecimal(e.target.value) }))}
                placeholder="184"
              />
              <span className="text-sm font-semibold text-muted-foreground">cm</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold">Área da Chapa</label>
            <div className="flex items-center gap-2">
              <Input value={areaChapa.toFixed(2)} readOnly className="bg-muted" />
              <span className="text-sm font-semibold text-muted-foreground">m²</span>
            </div>
          </div>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="bg-accent/5 border-l-4 border-accent rounded-lg p-4">
          <div className="text-xs uppercase text-muted-foreground">Sobra Total</div>
          <div className="text-xl font-bold text-primary">{sobra.toFixed(2)} m²</div>
        </div>
        <div className="bg-accent/5 border-l-4 border-accent rounded-lg p-4">
          <div className="text-xs uppercase text-muted-foreground">Aproveitamento</div>
          <div className="text-xl font-bold text-primary">{aproveitamento.toFixed(1)}%</div>
        </div>
        <div className="bg-accent/5 border-l-4 border-accent rounded-lg p-4">
          <div className="text-xs uppercase text-muted-foreground">Chapas Necessárias</div>
          <div className="text-xl font-bold text-success">{chapasNecessarias}</div>
        </div>
      </div>

      {/* Peças */}
      <div className="bg-card rounded-xl shadow-card border border-border overflow-hidden">
        <div className="px-5 py-3 flex justify-between items-center border-b border-border">
          <h3 className="font-semibold text-sm">Peças (medidas em cm)</h3>
          <Button size="sm" onClick={addPeca} className="bg-success hover:bg-success/90 text-success-foreground">
            <Plus className="w-3 h-3 mr-1" /> Nova Peça
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-secondary">
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Qtd</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Altura (cm)</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Largura (cm)</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Área (m²)</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Total (m²)</th>
                <th className="p-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {pecasComArea.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhuma peça adicionada</td></tr>
              ) : pecasComArea.map((p, i) => (
                <tr key={i} className="border-b border-border/50">
                  <td className="p-2"><Input className="w-20" value={p.quantidade} onChange={e => updatePeca(i, 'quantidade', e.target.value)} /></td>
                  <td className="p-2"><Input className="w-24" value={p.altura} onChange={e => updatePeca(i, 'altura', e.target.value)} /></td>
                  <td className="p-2"><Input className="w-24" value={p.largura} onChange={e => updatePeca(i, 'largura', e.target.value)} /></td>
                  <td className="p-3 text-primary font-medium">{p.areaPeca.toFixed(2)}</td>
                  <td className="p-3 text-primary font-medium">{p.areaTotal.toFixed(2)}</td>
                  <td className="p-2">
                    <Button size="sm" variant="destructive" onClick={() => removePeca(i)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-secondary">
                <th colSpan={4} className="p-3 text-right text-xs font-bold uppercase text-muted-foreground">Totais:</th>
                <th className="p-3 text-primary font-bold">{areaTotalPecas.toFixed(2)}</th>
                <th></th>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Resumo */}
        <div className="bg-secondary/50 px-5 py-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-xs text-muted-foreground">Área Total</div>
              <div className="text-lg font-bold text-primary">{areaTotalPecas.toFixed(2)} m²</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Sobra</div>
              <div className="text-lg font-bold text-primary">{sobra.toFixed(2)} m²</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Chapas</div>
              <div className="text-lg font-bold text-success">{chapasNecessarias}</div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 flex gap-2 justify-center border-t border-border">
          <Button variant="outline" onClick={limparPecas}>
            <RotateCcw className="w-4 h-4 mr-1" /> Limpar
          </Button>
          <Button className="bg-success hover:bg-success/90 text-success-foreground" onClick={exportar}>
            <Download className="w-4 h-4 mr-1" /> Exportar
          </Button>
        </div>
      </div>
    </div>
  );
}
