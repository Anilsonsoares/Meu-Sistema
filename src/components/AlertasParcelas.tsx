import { Venda, Cliente } from '@/types/comstilo';
import { AlertTriangle, Clock, CalendarCheck } from 'lucide-react';

interface AlertasParcelasProps {
  vendasPorMes: Record<string, Venda[]>;
  clientes: Cliente[];
}

interface ParcelaAlerta {
  clienteNome: string;
  valor: number;
  vencimento: string;
  tipo: 'vencida' | 'proxima';
}

export function AlertasParcelas({ vendasPorMes, clientes }: AlertasParcelasProps) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const em7dias = new Date(hoje);
  em7dias.setDate(em7dias.getDate() + 7);

  const alertas: ParcelaAlerta[] = [];

  Object.values(vendasPorMes).forEach(vendas => {
    vendas.forEach(v => {
      const cli = clientes.find(c => c.id === v.clienteId);
      const nome = cli?.nome || 'Cliente desconhecido';
      (v.parcelas || []).forEach(p => {
        if (p.pago) return;
        const dt = new Date(p.dataVencimento + 'T00:00:00');
        if (dt < hoje) {
          alertas.push({ clienteNome: nome, valor: p.valor, vencimento: p.dataVencimento, tipo: 'vencida' });
        } else if (dt <= em7dias) {
          alertas.push({ clienteNome: nome, valor: p.valor, vencimento: p.dataVencimento, tipo: 'proxima' });
        }
      });
    });
  });

  const vencidas = alertas.filter(a => a.tipo === 'vencida').sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  const proximas = alertas.filter(a => a.tipo === 'proxima').sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  if (vencidas.length === 0 && proximas.length === 0) {
    return (
      <div className="bg-card rounded-xl p-4 shadow-card border border-border mb-4">
        <div className="flex items-center gap-2 text-success">
          <CalendarCheck className="w-5 h-5" />
          <span className="text-sm font-semibold">Nenhuma parcela vencida ou próxima do vencimento</span>
        </div>
      </div>
    );
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtData = (d: string) => {
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}`;
  };

  const totalVencidas = vencidas.reduce((s, a) => s + a.valor, 0);
  const totalProximas = proximas.reduce((s, a) => s + a.valor, 0);

  return (
    <div className="bg-card rounded-xl p-4 shadow-card border border-border mb-4">
      <h3 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-warning" />
        Alertas de Parcelas
      </h3>

      <div className="grid sm:grid-cols-2 gap-3">
        {vencidas.length > 0 && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-destructive" />
              <span className="text-xs font-bold text-destructive uppercase">
                {vencidas.length} parcela{vencidas.length > 1 ? 's' : ''} vencida{vencidas.length > 1 ? 's' : ''} · {fmt(totalVencidas)}
              </span>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {vencidas.slice(0, 8).map((a, i) => (
                <div key={i} className="flex justify-between items-center text-xs">
                  <span className="truncate max-w-[55%] font-medium text-foreground">{a.clienteNome}</span>
                  <span className="text-destructive font-semibold">{fmt(a.valor)} · {fmtData(a.vencimento)}</span>
                </div>
              ))}
              {vencidas.length > 8 && <p className="text-xs text-muted-foreground">+{vencidas.length - 8} mais...</p>}
            </div>
          </div>
        )}

        {proximas.length > 0 && (
          <div className="bg-warning/5 border border-warning/20 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-warning" />
              <span className="text-xs font-bold text-warning uppercase">
                {proximas.length} parcela{proximas.length > 1 ? 's' : ''} nos próximos 7 dias · {fmt(totalProximas)}
              </span>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {proximas.slice(0, 8).map((a, i) => (
                <div key={i} className="flex justify-between items-center text-xs">
                  <span className="truncate max-w-[55%] font-medium text-foreground">{a.clienteNome}</span>
                  <span className="text-warning font-semibold">{fmt(a.valor)} · {fmtData(a.vencimento)}</span>
                </div>
              ))}
              {proximas.length > 8 && <p className="text-xs text-muted-foreground">+{proximas.length - 8} mais...</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
