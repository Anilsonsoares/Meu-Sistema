import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calculator, Plus, Trash2 } from 'lucide-react';
import { formatMoney } from '@/utils/formatMoney';

interface OpcaoPagamento {
  id: string;
  nome: string;
  desconto: number;
}

const OPCOES_INICIAIS: OpcaoPagamento[] = [
  { id: '1', nome: 'À vista (PIX/Dinheiro)', desconto: 10 },
  { id: '2', nome: '3x no cartão', desconto: 5 },
  { id: '3', nome: '6x no cartão', desconto: 3 },
  { id: '4', nome: '10x no cartão', desconto: 0 },
];

export interface SimuladorDescontoProps {
  valorTotal: number;
  onDadosChange?: (dados: { entradaValor: number; entradaPerc: number; opcoes: OpcaoPagamento[] }) => void;
}

export function SimuladorDesconto({ valorTotal, onDadosChange }: SimuladorDescontoProps) {
  const [aberto, setAberto] = useState(false);
  const [opcoes, setOpcoes] = useState<OpcaoPagamento[]>(OPCOES_INICIAIS);
  const [novoNome, setNovoNome] = useState('');
  const [novoDesconto, setNovoDesconto] = useState('');
  const [entradaPerc, setEntradaPerc] = useState(0);
  const [entradaValor, setEntradaValor] = useState(0);

  useEffect(() => {
    onDadosChange?.({ entradaValor, entradaPerc, opcoes });
  }, [entradaValor, entradaPerc, opcoes]);

  const handleEntradaPerc = (perc: number) => {
    const p = Math.min(100, Math.max(0, perc));
    setEntradaPerc(p);
    setEntradaValor(valorTotal * p / 100);
  };

  const handleEntradaValor = (val: number) => {
    const v = Math.min(valorTotal, Math.max(0, val));
    setEntradaValor(v);
    setEntradaPerc(valorTotal > 0 ? (v / valorTotal) * 100 : 0);
  };

  const valorRestante = valorTotal - entradaValor;

  const addOpcao = () => {
    if (!novoNome.trim()) return;
    setOpcoes(prev => [...prev, {
      id: String(Date.now()),
      nome: novoNome.trim(),
      desconto: Number(novoDesconto) || 0,
    }]);
    setNovoNome('');
    setNovoDesconto('');
  };

  const removeOpcao = (id: string) => {
    setOpcoes(prev => prev.filter(o => o.id !== id));
  };

  const updateDesconto = (id: string, desconto: number) => {
    setOpcoes(prev => prev.map(o => o.id === id ? { ...o, desconto } : o));
  };

  if (!aberto) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setAberto(true)}
        className="gap-1"
      >
        <Calculator className="h-4 w-4" />
        Simular Descontos
      </Button>
    );
  }

  return (
    <div className="border rounded-lg p-4 bg-muted/30 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm flex items-center gap-2 text-foreground">
          <Calculator className="h-4 w-4" />
          Simulador de Descontos
        </h4>
        <Button variant="ghost" size="sm" onClick={() => setAberto(false)} className="text-xs">
          Fechar
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Valor base: <strong>{formatMoney(valorTotal)}</strong>
      </p>

      {/* Entrada */}
      <div className="bg-background border rounded-md p-3 space-y-2">
        <span className="text-xs font-semibold text-foreground">Entrada</span>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label className="text-[10px] text-muted-foreground">Valor (R$)</label>
            <Input
              type="number"
              value={entradaValor || ''}
              onChange={e => handleEntradaValor(Number(e.target.value))}
              placeholder="0,00"
              className="h-8 text-xs"
              min={0}
              max={valorTotal}
            />
          </div>
          <div className="w-20">
            <label className="text-[10px] text-muted-foreground">%</label>
            <Input
              type="number"
              value={entradaPerc || ''}
              onChange={e => handleEntradaPerc(Number(e.target.value))}
              placeholder="0"
              className="h-8 text-xs"
              min={0}
              max={100}
            />
          </div>
        </div>
        {entradaValor > 0 && (
          <p className="text-xs text-muted-foreground">
            Restante após entrada: <strong className="text-foreground">{formatMoney(valorRestante)}</strong>
          </p>
        )}
      </div>

      {/* Opções de desconto */}
      <div className="space-y-2">
        {opcoes.map(op => {
          const base = entradaValor > 0 ? valorRestante : valorTotal;
          const valorComDesconto = base * (1 - op.desconto / 100);
          const economia = base - valorComDesconto;
          const totalFinal = entradaValor + valorComDesconto;
          return (
            <div key={op.id} className="flex items-center gap-2 bg-background rounded-md p-2 border">
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-foreground truncate block">{op.nome}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Input
                  type="number"
                  value={op.desconto}
                  onChange={e => updateDesconto(op.id, Number(e.target.value))}
                  className="w-16 h-7 text-xs text-center"
                  min={0}
                  max={100}
                />
                <span className="text-xs text-muted-foreground">%</span>
              </div>
              <div className="text-right shrink-0 min-w-[100px]">
                <span className="text-sm font-bold text-primary">{formatMoney(totalFinal)}</span>
                {economia > 0 && (
                  <span className="block text-[10px] text-green-600">-{formatMoney(economia)}</span>
                )}
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => removeOpcao(op.id)}>
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          );
        })}
      </div>

      {/* Add custom option */}
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="text-[10px] text-muted-foreground">Forma de pagamento</label>
          <Input
            value={novoNome}
            onChange={e => setNovoNome(e.target.value)}
            placeholder="Ex: 12x boleto"
            className="h-8 text-xs"
          />
        </div>
        <div className="w-20">
          <label className="text-[10px] text-muted-foreground">Desc. %</label>
          <Input
            type="number"
            value={novoDesconto}
            onChange={e => setNovoDesconto(e.target.value)}
            placeholder="0"
            className="h-8 text-xs"
            min={0}
            max={100}
          />
        </div>
        <Button variant="secondary" size="sm" onClick={addOpcao} className="h-8">
          <Plus className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
