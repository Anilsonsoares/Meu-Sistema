import { useState } from 'react';
import { Orcamento, Cliente, Venda, MetaVendas } from '@/types/comstilo';
import { TrendingUp, FileCheck, Users, Target, DollarSign, BarChart3, ClipboardList, UserCheck, Trophy, FileDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { toast } from 'sonner';
import { AlertasParcelas } from './AlertasParcelas';
import { gerarPdfDashboard } from '@/utils/gerarPdfDashboard';

interface DashboardProps {
  orcamentos: Orcamento[];
  clientes: Cliente[];
  vendasPorMes: Record<string, Venda[]>;
  metasVendas: MetaVendas;
  setMetasVendas: (fn: (prev: MetaVendas) => MetaVendas) => void;
}

type Periodo = 'mensal' | 'trimestral' | 'anual';

const MESES_CURTOS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const CORES_PIE = ['hsl(38, 92%, 50%)', 'hsl(217, 91%, 60%)', 'hsl(142, 72%, 29%)', 'hsl(0, 84%, 60%)'];

export function Dashboard({ orcamentos, clientes, vendasPorMes, metasVendas, setMetasVendas }: DashboardProps) {
  const hoje = new Date();
  const [anoFiltro, setAnoFiltro] = useState(hoje.getFullYear());
  const [periodo, setPeriodo] = useState<Periodo>('mensal');
  const [editandoMeta, setEditandoMeta] = useState(false);
  const [metaTemp, setMetaTemp] = useState('');

  const meses = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));

  // Dados mensais
  const dadosMensais = meses.map((mesNum, i) => {
    const chave = `${anoFiltro}-${mesNum}`;
    const vendas = vendasPorMes[chave] || [];
    const faturamento = vendas.reduce((s, v) => s + (v.valorProduto || 0), 0);
    const meta = metasVendas[chave] || 0;
    return { nome: MESES_CURTOS[i], faturamento, meta, chave, mesNum };
  });

  // Agrupar por período
  const dadosGrafico = periodo === 'mensal'
    ? dadosMensais
    : periodo === 'trimestral'
    ? [0, 3, 6, 9].map((start, i) => {
        const slice = dadosMensais.slice(start, start + 3);
        return {
          nome: `T${i + 1}`,
          faturamento: slice.reduce((s, d) => s + d.faturamento, 0),
          meta: slice.reduce((s, d) => s + d.meta, 0),
          chave: '',
          mesNum: '',
        };
      })
    : [{
        nome: String(anoFiltro),
        faturamento: dadosMensais.reduce((s, d) => s + d.faturamento, 0),
        meta: dadosMensais.reduce((s, d) => s + d.meta, 0),
        chave: '',
        mesNum: '',
      }];

  const faturamentoAnual = dadosMensais.reduce((s, d) => s + d.faturamento, 0);
  const metaAnual = dadosMensais.reduce((s, d) => s + d.meta, 0);

  const orcamentosAprovados = orcamentos.filter(o => {
    const ultima = o.versoes[o.versoes.length - 1];
    return ultima?.status === 'Aprovado';
  }).length;

  const totalOrcamentos = orcamentos.length;
  const taxaConversao = totalOrcamentos > 0 ? (orcamentosAprovados / totalOrcamentos * 100) : 0;

  const aprovadosValor = orcamentos
    .map(o => o.versoes[o.versoes.length - 1])
    .filter(v => v?.status === 'Aprovado');
  const somaAprovados = aprovadosValor.reduce((acc, v) => acc + (v?.total || 0), 0);
  const ticketMedio = aprovadosValor.length > 0 ? somaAprovados / aprovadosValor.length : 0;

  const clientesAtivosSet = new Set<string>();
  meses.forEach(mes => {
    const chave = `${anoFiltro}-${mes}`;
    (vendasPorMes[chave] || []).forEach(v => {
      if (v.clienteId) clientesAtivosSet.add(v.clienteId);
    });
  });

  let vendasPendentes = 0;
  Object.values(vendasPorMes).forEach(mes => {
    mes.forEach(v => { vendasPendentes += (v.valorProduto || 0) - (v.totalEntrada || 0); });
  });

  // Top clientes
  const vendasPorCliente: Record<string, number> = {};
  Object.values(vendasPorMes).forEach(mes => {
    mes.forEach(v => {
      if (v.clienteId) {
        vendasPorCliente[v.clienteId] = (vendasPorCliente[v.clienteId] || 0) + (v.valorProduto || 0);
      }
    });
  });
  const topClientes = Object.entries(vendasPorCliente)
    .map(([id, total]) => {
      const cli = clientes.find(c => c.id === id);
      return { nome: cli?.nome || 'Desconhecido', total };
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // Status count
  const statusCount = { 'Em elaboração': 0, 'Enviado': 0, 'Aprovado': 0, 'Perdido': 0 };
  orcamentos.forEach(o => {
    const s = o.versoes[o.versoes.length - 1]?.status || 'Em elaboração';
    if (s in statusCount) statusCount[s as keyof typeof statusCount]++;
  });

  const pieData = Object.entries(statusCount)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  // Comissões anuais – CORRIGIDO
  const comissoesAnuais = {
    marceneiro: dadosMensais.reduce((s, d) => {
      const vendas = vendasPorMes[d.chave] || [];
      return s + vendas.reduce((a, v) => a + (v.comissaoMarceneiro || 0), 0);
    }, 0),
    vendedor: dadosMensais.reduce((s, d) => {
      const vendas = vendasPorMes[d.chave] || [];
      return s + vendas.reduce((a, v) => a + (v.comissaoVendedor || 0), 0);
    }, 0),
    empresa: dadosMensais.reduce((s, d) => {
      const vendas = vendasPorMes[d.chave] || [];
      return s + vendas.reduce((a, v) => a + (v.empresa || 0), 0);
    }, 0),
  };

  // Progresso da meta
  const progressoMeta = metaAnual > 0 ? Math.min(100, (faturamentoAnual / metaAnual) * 100) : 0;

  const salvarMetaMensal = () => {
    const valor = Number(metaTemp);
    if (isNaN(valor) || valor < 0) return;
    const novasMetas: MetaVendas = {};
    meses.forEach(m => {
      novasMetas[`${anoFiltro}-${m}`] = valor;
    });
    setMetasVendas(prev => ({ ...prev, ...novasMetas }));
    setEditandoMeta(false);
    toast.success(`Meta de ${formatMoney(valor)}/mês definida para ${anoFiltro}`);
  };

  // Valores por status
  const valorEmElaboracao = orcamentos
    .map(o => o.versoes[o.versoes.length - 1])
    .filter(v => v?.status === 'Em elaboração')
    .reduce((acc, v) => acc + (v?.total || 0), 0);

  const valorEnviado = orcamentos
    .map(o => o.versoes[o.versoes.length - 1])
    .filter(v => v?.status === 'Enviado')
    .reduce((acc, v) => acc + (v?.total || 0), 0);

  const kpis = [
    { label: 'Faturamento Anual', value: formatMoney(faturamentoAnual), icon: <TrendingUp className="w-5 h-5" /> },
    { label: 'Em Elaboração', value: formatMoney(valorEmElaboracao), icon: <ClipboardList className="w-5 h-5" />, highlight: 'text-warning' },
    { label: 'Enviados', value: formatMoney(valorEnviado), icon: <FileCheck className="w-5 h-5" />, highlight: 'text-accent' },
    { label: 'Taxa de Conversão', value: `${taxaConversao.toFixed(1)}%`, icon: <Target className="w-5 h-5" /> },
    { label: 'Ticket Médio', value: formatMoney(ticketMedio), icon: <DollarSign className="w-5 h-5" /> },
    { label: 'Clientes Ativos', value: String(clientesAtivosSet.size), icon: <UserCheck className="w-5 h-5" /> },
    { label: 'Vendas Pendentes', value: formatMoney(vendasPendentes), icon: <BarChart3 className="w-5 h-5" /> },
    { label: 'Total Orçamentos', value: String(totalOrcamentos), icon: <ClipboardList className="w-5 h-5" /> },
  ];

  const statusColors: Record<string, string> = {
    'Em elaboração': 'bg-warning/20 text-warning',
    'Enviado': 'bg-accent/20 text-accent',
    'Aprovado': 'bg-success/20 text-success',
    'Perdido': 'bg-destructive/20 text-destructive',
  };

  const tooltipFormatter = (value: number) => formatMoney(value);

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-2 border-b-2 border-accent">
        <h2 className="text-xl font-bold text-primary">Dashboard</h2>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => gerarPdfDashboard(orcamentos, clientes, vendasPorMes, metasVendas, anoFiltro)}
            className="h-9 gap-1.5"
          >
            <FileDown className="w-4 h-4" />
            Exportar PDF
          </Button>
          <Input
            type="number" min={2020} max={2035}
            value={anoFiltro}
            onChange={e => setAnoFiltro(Number(e.target.value))}
            className="w-24 h-9"
          />
          {(['mensal', 'trimestral', 'anual'] as Periodo[]).map(p => (
            <Button
              key={p}
              size="sm"
              variant={periodo === p ? 'default' : 'outline'}
              onClick={() => setPeriodo(p)}
              className="capitalize h-9"
            >
              {p}
            </Button>
          ))}
        </div>
      </div>

      {/* Alertas de Parcelas */}
      <AlertasParcelas vendasPorMes={vendasPorMes} clientes={clientes} />

      {/* Meta de vendas */}
      <div className="bg-card rounded-xl p-4 shadow-card border border-border mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-warning" />
            <span className="text-sm font-semibold text-primary">Meta Anual {anoFiltro}</span>
          </div>
          {!editandoMeta ? (
            <Button size="sm" variant="outline" onClick={() => { setEditandoMeta(true); setMetaTemp(String(metasVendas[`${anoFiltro}-01`] || 0)); }}>
              Definir Meta Mensal
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                type="number" placeholder="Valor mensal" className="w-32 h-8"
                value={metaTemp}
                onChange={e => setMetaTemp(e.target.value)}
              />
              <Button size="sm" onClick={salvarMetaMensal} className="bg-success hover:bg-success/90 text-success-foreground h-8">Salvar</Button>
              <Button size="sm" variant="outline" onClick={() => setEditandoMeta(false)} className="h-8">Cancelar</Button>
            </div>
          )}
        </div>
        {metaAnual > 0 && (
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>{formatMoney(faturamentoAnual)} de {formatMoney(metaAnual)}</span>
              <span>{progressoMeta.toFixed(1)}%</span>
            </div>
            <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progressoMeta}%`,
                  background: progressoMeta >= 100
                    ? 'hsl(142, 72%, 29%)'
                    : progressoMeta >= 70
                    ? 'hsl(217, 91%, 60%)'
                    : 'hsl(38, 92%, 50%)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {kpis.map(kpi => (
          <div key={kpi.label} className="bg-card rounded-xl p-4 shadow-card border border-border text-center">
            <div className="flex justify-center text-accent mb-2">{kpi.icon}</div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">{kpi.label}</div>
            <div className="text-xl font-bold text-primary">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Charts area */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Vendas Mensais - Recharts */}
        <div className="bg-card rounded-xl p-5 shadow-card border border-border">
          <h3 className="text-sm font-semibold text-primary mb-3 pb-2 border-b border-dashed border-border">
            Vendas {periodo === 'mensal' ? 'Mensais' : periodo === 'trimestral' ? 'Trimestrais' : 'Anuais'} ({anoFiltro})
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={dadosGrafico} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
              <XAxis dataKey="nome" tick={{ fontSize: 11 }} stroke="hsl(215, 16%, 47%)" />
              <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} stroke="hsl(215, 16%, 47%)" />
              <Tooltip formatter={tooltipFormatter} />
              <Bar dataKey="faturamento" name="Faturamento" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
              {metaAnual > 0 && (
                <Bar dataKey="meta" name="Meta" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} opacity={0.4} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Orçamentos por Status - Pie */}
        <div className="bg-card rounded-xl p-5 shadow-card border border-border">
          <h3 className="text-sm font-semibold text-primary mb-3 pb-2 border-b border-dashed border-border">
            Orçamentos por Status
          </h3>
          {pieData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Nenhum orçamento registrado</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%" cy="50%"
                  innerRadius={50} outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={CORES_PIE[i % CORES_PIE.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}

          {/* Top Clientes */}
          <h3 className="text-sm font-semibold text-primary mt-2 mb-3 pb-2 border-b border-dashed border-border">
            Top 5 Clientes
          </h3>
          {topClientes.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">Nenhuma venda registrada</p>
          ) : (
            <div className="space-y-2">
              {topClientes.map((cli, i) => (
                <div key={i} className="flex justify-between items-center text-sm">
                  <span className="font-medium truncate max-w-[60%]">{cli.nome}</span>
                  <span className="text-success font-semibold">{formatMoney(cli.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Comissões e Evolução */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Evolução mensal - Line chart */}
        <div className="bg-card rounded-xl p-5 shadow-card border border-border">
          <h3 className="text-sm font-semibold text-primary mb-3 pb-2 border-b border-dashed border-border">
            Evolução Mensal ({anoFiltro})
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={dadosMensais} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
              <XAxis dataKey="nome" tick={{ fontSize: 11 }} stroke="hsl(215, 16%, 47%)" />
              <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} stroke="hsl(215, 16%, 47%)" />
              <Tooltip formatter={tooltipFormatter} />
              <Line type="monotone" dataKey="faturamento" name="Faturamento" stroke="hsl(217, 91%, 60%)" strokeWidth={2} dot={{ r: 4 }} />
              {metaAnual > 0 && (
                <Line type="monotone" dataKey="meta" name="Meta" stroke="hsl(38, 92%, 50%)" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Resumo de Comissões */}
        <div className="bg-card rounded-xl p-5 shadow-card border border-border">
          <h3 className="text-sm font-semibold text-primary mb-3 pb-2 border-b border-dashed border-border">
            Comissões Anuais ({anoFiltro})
          </h3>
          <div className="space-y-4 mt-4">
            {[
              { label: 'Marceneiro', valor: comissoesAnuais.marceneiro, cor: 'bg-accent' },
              { label: 'Vendedor', valor: comissoesAnuais.vendedor, cor: 'bg-success' },
              { label: 'Empresa', valor: comissoesAnuais.empresa, cor: 'bg-warning' },
            ].map(c => {
              const max = Math.max(comissoesAnuais.marceneiro, comissoesAnuais.vendedor, comissoesAnuais.empresa, 1);
              const pct = (c.valor / max) * 100;
              return (
                <div key={c.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{c.label}</span>
                    <span className="font-semibold text-primary">{formatMoney(c.valor)}</span>
                  </div>
                  <div className="h-3 bg-secondary rounded-full overflow-hidden">
                    <div className={`h-full ${c.cor} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatMoney(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}