import { useState, useEffect, useMemo } from 'react';
import { Venda, ConfigVendas, Cliente, Orcamento, Parcela, Profissional } from '@/types/comstilo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Save, Trash2, Download, CheckCircle, FileDown, ChevronDown, ChevronUp, Check, X, Truck, FileText, Users, UserPlus, Edit, XCircle, Receipt } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { gerarPdfVendaMensal, gerarPdfMiniContratoVenda } from '@/utils/gerarPdfVenda';
import { SimuladorDesconto } from './SimuladorDesconto';
import { toast } from 'sonner';

interface VendasProps {
  vendasPorMes: Record<string, Venda[]>;
  setVendasPorMes: (fn: (prev: Record<string, Venda[]>) => Record<string, Venda[]>) => void;
  configVendas: ConfigVendas;
  setConfigVendas: (fn: (prev: ConfigVendas) => ConfigVendas) => void;
  clientes: Cliente[];
  orcamentos: Orcamento[];
}

const MESES_NOMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

export function Vendas({ vendasPorMes, setVendasPorMes, configVendas, setConfigVendas, clientes, orcamentos }: VendasProps) {
  const hoje = new Date();
  const [mes, setMes] = useState((hoje.getMonth() + 1).toString().padStart(2, '0'));
  const [ano, setAno] = useState(hoje.getFullYear());
  const chave = `${ano}-${mes}`;
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [parcelasAberta, setParcelasAberta] = useState<number | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<'vendas' | 'comissoes' | 'profissionais'>('vendas');

  // Gerenciamento de profissionais
  const [profissionais, setProfissionais] = useState<Profissional[]>(() => {
    const saved = localStorage.getItem('profissionais');
    if (saved) {
      return JSON.parse(saved);
    }
    // Dados iniciais
    return [
      { id: '1', nome: 'João Marceneiro', tipo: 'marceneiro' },
      { id: '2', nome: 'José Marceneiro', tipo: 'marceneiro' },
      { id: '3', nome: 'Maria Vendedora', tipo: 'vendedor' },
      { id: '4', nome: 'Carlos Vendedor', tipo: 'vendedor' },
    ];
  });
  const [editandoProfissional, setEditandoProfissional] = useState<Profissional | null>(null);
  const [novoProfissionalNome, setNovoProfissionalNome] = useState('');
  const [novoProfissionalTipo, setNovoProfissionalTipo] = useState<'marceneiro' | 'vendedor'>('marceneiro');

  // Salvar profissionais no localStorage
  useEffect(() => {
    localStorage.setItem('profissionais', JSON.stringify(profissionais));
  }, [profissionais]);

  // Funções para profissionais
  const adicionarProfissional = () => {
    if (!novoProfissionalNome.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }
    const novo: Profissional = {
      id: Date.now().toString(),
      nome: novoProfissionalNome.trim(),
      tipo: novoProfissionalTipo,
    };
    setProfissionais(prev => [...prev, novo]);
    setNovoProfissionalNome('');
    toast.success('Profissional adicionado');
  };

  const removerProfissional = (id: string) => {
    if (confirm('Remover este profissional? Isso pode afetar vendas já registradas.')) {
      setProfissionais(prev => prev.filter(p => p.id !== id));
      toast.success('Profissional removido');
    }
  };

  const editarProfissional = (prof: Profissional) => {
    setEditandoProfissional(prof);
    setNovoProfissionalNome(prof.nome);
    setNovoProfissionalTipo(prof.tipo);
  };

  const salvarEdicaoProfissional = () => {
    if (!editandoProfissional) return;
    if (!novoProfissionalNome.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }
    setProfissionais(prev => prev.map(p =>
      p.id === editandoProfissional.id
        ? { ...p, nome: novoProfissionalNome.trim(), tipo: novoProfissionalTipo }
        : p
    ));
    setEditandoProfissional(null);
    setNovoProfissionalNome('');
    toast.success('Profissional atualizado');
  };

  useEffect(() => {
    setVendas(vendasPorMes[chave] ? JSON.parse(JSON.stringify(vendasPorMes[chave])) : []);
  }, [chave, vendasPorMes]);

  const handleGerarMiniContrato = (venda: Venda) => {
    try {
      gerarPdfMiniContratoVenda(venda, clientes.find(c => c.id === venda.clienteId));
      toast.success('Mini contrato em PDF gerado com sucesso.');
    } catch (error) {
      console.error('Erro ao gerar mini contrato PDF:', error);
      toast.error('Não foi possível gerar o PDF do mini contrato.');
    }
  };

  const salvar = () => {
    setVendasPorMes(prev => ({ ...prev, [chave]: [...vendas] }));
    toast.success('Vendas salvas!');
  };

  const addVenda = () => {
    setVendas(prev => [...prev, {
      id: Date.now() + Math.random(),
      clienteId: '',
      valorProduto: 0,
      totalEntrada: 0,
      qtdeVezes: 1,
      material: 0,
      empresa: 0,
      comissaoVendedor: 0,
      comissaoMarceneiro: 0,
      marceneiroId: '',
      vendedorId: '',
      fechamento: '',
      entrega: '',
      obs: '',
      parcelas: [],
      comissaoMarceneiroPaga: false,
      comissaoVendedorPaga: false,
    }]);
  };

  const allVendas = useMemo(() => Object.values(vendasPorMes).flat(), [vendasPorMes]);

  const orcamentosAprovados = useMemo(() => {
    return orcamentos.filter(o => {
      const v = o.versoes[o.versoes.length - 1];
      if (v?.status !== 'Aprovado') return false;
      return !allVendas.some(venda => venda.orcamentoNumero === o.numero);
    });
  }, [orcamentos, allVendas]);

  const converterOrcamento = (orc: typeof orcamentos[0]) => {
    const v = orc.versoes[orc.versoes.length - 1];
    if (!v) return;
    const clienteMatch = clientes.find(c => c.nome === v.cliente?.nome);
    const novaVenda: Venda = {
      id: Date.now() + Math.random(),
      clienteId: clienteMatch?.id || '',
      orcamentoNumero: orc.numero,
      valorProduto: v.total,
      totalEntrada: 0,
      qtdeVezes: 1,
      material: v.totalMaterial,
      empresa: v.totalEmpresa,
      comissaoVendedor: v.totalVendedor,
      comissaoMarceneiro: v.totalMarceneiro,
      marceneiroId: '',
      vendedorId: '',
      fechamento: new Date().toISOString().split('T')[0],
      entrega: '',
      obs: `Orçamento ${orc.numero} - ${v.descricao || ''}`.trim(),
      parcelas: [],
      comissaoMarceneiroPaga: false,
      comissaoVendedorPaga: false,
    };
    setVendas(prev => [...prev, novaVenda]);
    toast.success(`Orçamento ${orc.numero} convertido em venda!`);
  };

  const updateVenda = (idx: number, field: keyof Venda, value: string | number) => {
    setVendas(prev => prev.map((v, i) => {
      if (i !== idx) return v;
      const updated = { ...v, [field]: value };
      if (field === 'valorProduto') {
        const val = Number(value);
        updated.material = val * (configVendas.percMaterial / 100);
        updated.empresa = val * (configVendas.percEmpresa / 100);
        updated.comissaoVendedor = val * (configVendas.percVenda / 100);
        updated.comissaoMarceneiro = val * (configVendas.percMarceneiro / 100);
      }
      return updated;
    }));
  };

  const removeVenda = (idx: number) => {
    if (!confirm('Remover esta venda?')) return;
    setVendas(prev => prev.filter((_, i) => i !== idx));
  };

  // Parcelas
  const gerarParcelas = (idx: number) => {
    const v = vendas[idx];
    const saldo = (v.valorProduto || 0) - (v.totalEntrada || 0);
    const qtde = v.qtdeVezes || 1;
    if (saldo <= 0 || qtde <= 0) return;
    const valorParcela = saldo / qtde;
    const novasParcelas: Parcela[] = Array.from({ length: qtde }, (_, i) => {
      const data = new Date();
      data.setMonth(data.getMonth() + i + 1);
      return {
        id: `${Date.now()}-${i}`,
        valor: Number(valorParcela.toFixed(2)),
        dataVencimento: data.toISOString().split('T')[0],
        pago: false,
      };
    });
    setVendas(prev => prev.map((v, i) => i === idx ? { ...v, parcelas: novasParcelas } : v));
  };

  const toggleParcela = (vendaIdx: number, parcelaId: string) => {
    setVendas(prev => prev.map((v, i) => {
      if (i !== vendaIdx) return v;
      const parcelas = (v.parcelas || []).map(p =>
        p.id === parcelaId
          ? { ...p, pago: !p.pago, dataPagamento: !p.pago ? new Date().toISOString().split('T')[0] : undefined }
          : p
      );
      const totalPago = parcelas.filter(p => p.pago).reduce((s, p) => s + p.valor, 0) + (v.totalEntrada || 0);
      return { ...v, parcelas, totalEntrada: totalPago };
    }));
  };

  const totais = vendas.reduce((acc, v) => ({
    valorProduto: acc.valorProduto + (v.valorProduto || 0),
    totalEntrada: acc.totalEntrada + (v.totalEntrada || 0),
    material: acc.material + (v.material || 0),
    empresa: acc.empresa + (v.empresa || 0),
    comissaoVendedor: acc.comissaoVendedor + (v.comissaoVendedor || 0),
    comissaoMarceneiro: acc.comissaoMarceneiro + (v.comissaoMarceneiro || 0),
  }), { valorProduto: 0, totalEntrada: 0, material: 0, empresa: 0, comissaoVendedor: 0, comissaoMarceneiro: 0 });

  // Resumo anual
  const resumoAnual = Array.from({ length: 12 }, (_, i) => {
    const mesNum = (i + 1).toString().padStart(2, '0');
    const key = `${ano}-${mesNum}`;
    const v = vendasPorMes[key] || [];
    return {
      mes: MESES_NOMES[i],
      vendas: v.reduce((s, x) => s + (x.valorProduto || 0), 0),
      empresa: v.reduce((s, x) => s + (x.empresa || 0), 0),
      marceneiro: v.reduce((s, x) => s + (x.comissaoMarceneiro || 0), 0),
      comissao: v.reduce((s, x) => s + (x.comissaoVendedor || 0), 0),
    };
  });

  const totalAnual = resumoAnual.reduce((acc, r) => ({
    vendas: acc.vendas + r.vendas,
    empresa: acc.empresa + r.empresa,
    marceneiro: acc.marceneiro + r.marceneiro,
    comissao: acc.comissao + r.comissao,
  }), { vendas: 0, empresa: 0, marceneiro: 0, comissao: 0 });

  // Relatório de comissões detalhado (agrupado por profissional)
  const comissoesPorProfissional = useMemo(() => {
    const grupos: Record<string, { id: string; nome: string; tipo: string; total: number; pago: number; pendente: number; detalhes: any[] }> = {};
    Object.entries(vendasPorMes).forEach(([mesKey, vendasMes]) => {
      vendasMes.forEach(v => {
        // Marceneiro
        if (v.marceneiroId && v.comissaoMarceneiro > 0) {
          const prof = profissionais.find(p => p.id === v.marceneiroId);
          if (prof) {
            const key = prof.id;
            if (!grupos[key]) {
              grupos[key] = {
                id: prof.id,
                nome: prof.nome,
                tipo: 'marceneiro',
                total: 0,
                pago: 0,
                pendente: 0,
                detalhes: [],
              };
            }
            grupos[key].total += v.comissaoMarceneiro;
            if (v.comissaoMarceneiroPaga) grupos[key].pago += v.comissaoMarceneiro;
            else grupos[key].pendente += v.comissaoMarceneiro;
            grupos[key].detalhes.push({
              mes: mesKey,
              cliente: clientes.find(c => c.id === v.clienteId)?.nome || 'N/A',
              valorVenda: v.valorProduto,
              comissao: v.comissaoMarceneiro,
              paga: v.comissaoMarceneiroPaga,
              vendaId: v.id,
            });
          }
        }
        // Vendedor
        if (v.vendedorId && v.comissaoVendedor > 0) {
          const prof = profissionais.find(p => p.id === v.vendedorId);
          if (prof) {
            const key = prof.id;
            if (!grupos[key]) {
              grupos[key] = {
                id: prof.id,
                nome: prof.nome,
                tipo: 'vendedor',
                total: 0,
                pago: 0,
                pendente: 0,
                detalhes: [],
              };
            }
            grupos[key].total += v.comissaoVendedor;
            if (v.comissaoVendedorPaga) grupos[key].pago += v.comissaoVendedor;
            else grupos[key].pendente += v.comissaoVendedor;
            grupos[key].detalhes.push({
              mes: mesKey,
              cliente: clientes.find(c => c.id === v.clienteId)?.nome || 'N/A',
              valorVenda: v.valorProduto,
              comissao: v.comissaoVendedor,
              paga: v.comissaoVendedorPaga,
              vendaId: v.id,
            });
          }
        }
      });
    });
    return Object.values(grupos);
  }, [vendasPorMes, profissionais, clientes]);

  const toggleComissao = (vendaId: number, tipo: 'marceneiro' | 'vendedor') => {
    // Procura em qual mês essa venda está
    let mesEncontrado = null;
    let vendaEncontrada = null;
    for (const [chave, vendasDoMes] of Object.entries(vendasPorMes)) {
      const venda = vendasDoMes.find(v => v.id === vendaId);
      if (venda) {
        mesEncontrado = chave;
        vendaEncontrada = venda;
        break;
      }
    }
    if (!mesEncontrado || !vendaEncontrada) return;

    // Atualiza o status da comissão
    setVendasPorMes(prev => {
      const vendasAtualizadas = prev[mesEncontrado].map(v => {
        if (v.id !== vendaId) return v;
        if (tipo === 'marceneiro') {
          return { ...v, comissaoMarceneiroPaga: !(v.comissaoMarceneiroPaga ?? false) };
        } else {
          return { ...v, comissaoVendedorPaga: !(v.comissaoVendedorPaga ?? false) };
        }
      });
      return { ...prev, [mesEncontrado]: vendasAtualizadas };
    });
    toast.success(`Comissão de ${tipo === 'marceneiro' ? 'marceneiro' : 'vendedor'} ${vendaEncontrada.comissaoMarceneiroPaga ? 'desmarcada' : 'marcada'} como paga.`);
  };

  const exportCSV = () => {
    const header = 'Cliente;Valor Produto;Total Entrada;Material;Empresa;Comissão Vendedor;Comissão Marceneiro;Marceneiro;Vendedor;Fechamento;Entrega;Obs';
    const rows = vendas.map(v => {
      const cli = clientes.find(c => c.id === v.clienteId)?.nome || '';
      const marceneiroNome = profissionais.find(p => p.id === v.marceneiroId)?.nome || '';
      const vendedorNome = profissionais.find(p => p.id === v.vendedorId)?.nome || '';
      return `"${cli}";${v.valorProduto};${v.totalEntrada};${v.material};${v.empresa};${v.comissaoVendedor};${v.comissaoMarceneiro};"${marceneiroNome}";"${vendedorNome}";${v.fechamento};${v.entrega};"${v.obs}"`;
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `vendas_${ano}_${mes}.csv`;
    link.click();
    toast.success('CSV exportado!');
  };

  const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Função auxiliar para gerar recibo (usada nos botões)
  const gerarRecibo = (prof: typeof comissoesPorProfissional[0], apenasPagas: boolean = false) => {
    const detalhes = prof.detalhes
      .filter(d => apenasPagas ? d.paga : true)
      .map(d => ({
        mes: d.mes,
        cliente: d.cliente,
        valorVenda: d.valorVenda,
        comissao: d.comissao,
        paga: d.paga,
      }));
    if (apenasPagas && detalhes.length === 0) {
      toast.error('Nenhuma comissão paga encontrada para este profissional.');
      return;
    }
    const totaisRecibo = {
      total: detalhes.reduce((s, d) => s + d.comissao, 0),
      pago: detalhes.filter(d => d.paga).reduce((s, d) => s + d.comissao, 0),
      pendente: detalhes.filter(d => !d.paga).reduce((s, d) => s + d.comissao, 0),
    };
    import('@/utils/gerarPdfVenda').then(({ gerarPdfReciboComissao }) => {
      gerarPdfReciboComissao(
        { id: prof.id, nome: prof.nome, tipo: prof.tipo },
        detalhes,
        ano,
        totaisRecibo
      );
    });
  };

  return (
    <div className="animate-fade-in space-y-6">
      <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">
        Controle de Vendas Mensal
      </h2>

      {/* Abas */}
      <div className="flex gap-2 border-b border-border">
        {[
          { id: 'vendas' as const, label: 'Vendas' },
          { id: 'comissoes' as const, label: 'Relatório de Comissões' },
          { id: 'profissionais' as const, label: 'Profissionais' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setAbaAtiva(tab.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              abaAtiva === tab.id
                ? 'border-accent text-accent'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {abaAtiva === 'vendas' && (
        <>
          {/* Orçamentos aprovados */}
          {orcamentosAprovados.length > 0 && (
            <section>
              <h3 className="text-lg font-bold text-primary mb-3">Orçamentos Aprovados — Aguardando Venda</h3>
              <div className="bg-card rounded-xl shadow-card border-2 border-success/30 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-success/10">
                      <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Nº</th>
                      <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Cliente</th>
                      <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Descrição</th>
                      <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Valor (R$)</th>
                      <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orcamentosAprovados.map(o => {
                      const v = o.versoes[o.versoes.length - 1];
                      return (
                        <tr key={o.numero} className="border-b border-border/50 hover:bg-success/5">
                          <td className="p-3 font-medium">{o.numero}</td>
                          <td className="p-3">{v?.cliente?.nome}</td>
                          <td className="p-3 text-muted-foreground">{v?.descricao || '—'}</td>
                          <td className="p-3 font-semibold">R$ {(v?.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="p-3">
                            <Button size="sm" className="bg-success hover:bg-success/90 text-success-foreground" onClick={() => converterOrcamento(o)}>
                              <CheckCircle className="w-4 h-4 mr-1" /> Converter em Venda
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Config */}
          <div className="bg-secondary/50 rounded-xl p-4 flex flex-wrap gap-3 items-end">
            {[
              { label: '% Material', key: 'percMaterial' as const },
              { label: '% Empresa', key: 'percEmpresa' as const },
              { label: '% Venda', key: 'percVenda' as const },
              { label: '% Marceneiro', key: 'percMarceneiro' as const },
            ].map(c => (
              <div key={c.key} className="flex flex-col gap-1 min-w-[100px]">
                <label className="text-xs font-semibold">{c.label}</label>
                <Input
                  type="number" min={0} max={100} step={0.1}
                  value={configVendas[c.key]}
                  onChange={e => setConfigVendas(prev => ({ ...prev, [c.key]: Number(e.target.value) }))}
                  className="w-24"
                />
              </div>
            ))}
          </div>

          {/* Month selector */}
          <div className="flex flex-wrap gap-2 items-center">
            <select value={mes} onChange={e => setMes(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
              {MESES_NOMES.map((m, i) => <option key={i} value={(i + 1).toString().padStart(2, '0')}>{m}</option>)}
            </select>
            <Input type="number" value={ano} onChange={e => setAno(Number(e.target.value))} className="w-24" min={2020} max={2030} />
            <Button onClick={salvar} className="bg-success hover:bg-success/90 text-success-foreground">
              <Save className="w-4 h-4 mr-1" /> Salvar
            </Button>
            <Button variant="outline" onClick={exportCSV}>
              <Download className="w-4 h-4 mr-1" /> CSV
            </Button>
            <Button variant="outline" onClick={() => gerarPdfVendaMensal(vendas, clientes, mes, ano)}>
              <FileDown className="w-4 h-4 mr-1" /> PDF
            </Button>
          </div>

          {/* Sales table */}
          <div className="bg-card rounded-xl shadow-card border border-border overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-secondary">
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Cliente</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Valor (R$)</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Entrada (R$)</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Saldo</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Parcelas</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Material</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Empresa</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Vendedor</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Marceneiro</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Fechamento</th>
                  <th className="p-2 text-left font-bold uppercase text-muted-foreground">Entrega</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody>
                {vendas.length === 0 ? (
                  <tr><td colSpan={12} className="p-6 text-center text-muted-foreground text-sm">Nenhuma venda neste mês</td></tr>
                ) : vendas.map((v, i) => {
                  const saldo = (v.valorProduto || 0) - (v.totalEntrada || 0);
                  const parcelas = v.parcelas || [];
                  const parcelasPagas = parcelas.filter(p => p.pago).length;
                  return (
                    <>
                      <tr key={v.id} className={`border-b border-border/50 ${saldo > 0 ? 'bg-warning/5' : ''}`}>
                        <td className="p-1">
                          <select value={v.clienteId} onChange={e => updateVenda(i, 'clienteId', e.target.value)} className="w-32 h-8 rounded border border-input bg-background px-2 text-xs">
                            <option value="">Selecione</option>
                            {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                          </select>
                        </td>
                        <td className="p-1"><Input type="number" className="w-24 h-8 text-xs" value={v.valorProduto} onChange={e => updateVenda(i, 'valorProduto', Number(e.target.value))} /></td>
                        <td className="p-1"><Input type="number" className="w-24 h-8 text-xs" value={v.totalEntrada} onChange={e => updateVenda(i, 'totalEntrada', Number(e.target.value))} /></td>
                        <td className="p-2 font-semibold">{fmt(saldo)}</td>
                        <td className="p-1">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1">
                              <Input type="number" className="w-14 h-8 text-xs" min={1} value={v.qtdeVezes} onChange={e => updateVenda(i, 'qtdeVezes', Number(e.target.value))} disabled={!!v.saldoNaEntrega} />
                              <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => gerarParcelas(i)} disabled={!!v.saldoNaEntrega}>
                                Gerar
                              </Button>
                              {parcelas.length > 0 && !v.saldoNaEntrega && (
                                <Button
                                  size="sm" variant="ghost" className="h-7 w-7 p-0"
                                  onClick={() => setParcelasAberta(parcelasAberta === i ? null : i)}
                                >
                                  {parcelasAberta === i ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                </Button>
                              )}
                              {parcelas.length > 0 && !v.saldoNaEntrega && (
                                <span className="text-xs text-muted-foreground">{parcelasPagas}/{parcelas.length}</span>
                              )}
                            </div>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <Checkbox
                                checked={!!v.saldoNaEntrega}
                                onCheckedChange={(checked) => {
                                  setVendas(prev => prev.map((vd, vi) => vi === i ? { ...vd, saldoNaEntrega: !!checked, parcelas: checked ? [] : vd.parcelas } : vd));
                                }}
                                className="h-3.5 w-3.5"
                              />
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <Truck className="w-3 h-3" /> Pagar na entrega
                              </span>
                            </label>
                            {v.saldoNaEntrega && saldo > 0 && (
                              <span className="text-[10px] font-semibold text-accent">
                                R$ {fmt(saldo)} na entrega
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-1"><Input type="number" className="w-20 h-8 text-xs" value={v.material} onChange={e => updateVenda(i, 'material', Number(e.target.value))} /></td>
                        <td className="p-1"><Input type="number" className="w-20 h-8 text-xs" value={v.empresa} onChange={e => updateVenda(i, 'empresa', Number(e.target.value))} /></td>
                        <td className="p-1">
                          <div className="flex flex-col gap-1">
                            <select
                              value={v.vendedorId || ''}
                              onChange={e => updateVenda(i, 'vendedorId', e.target.value)}
                              className="w-28 h-8 rounded border border-input bg-background px-2 text-xs"
                            >
                              <option value="">Selecione</option>
                              {profissionais.filter(p => p.tipo === 'vendedor').map(p => (
                                <option key={p.id} value={p.id}>{p.nome}</option>
                              ))}
                            </select>
                            <Input type="number" className="w-20 h-8 text-xs" value={v.comissaoVendedor} disabled />
                          </div>
                        </td>
                        <td className="p-1">
                          <div className="flex flex-col gap-1">
                            <select
                              value={v.marceneiroId || ''}
                              onChange={e => updateVenda(i, 'marceneiroId', e.target.value)}
                              className="w-28 h-8 rounded border border-input bg-background px-2 text-xs"
                            >
                              <option value="">Selecione</option>
                              {profissionais.filter(p => p.tipo === 'marceneiro').map(p => (
                                <option key={p.id} value={p.id}>{p.nome}</option>
                              ))}
                            </select>
                            <Input type="number" className="w-20 h-8 text-xs" value={v.comissaoMarceneiro} disabled />
                          </div>
                        </td>
                        <td className="p-1"><Input type="date" className="w-32 h-8 text-xs" value={v.fechamento} onChange={e => updateVenda(i, 'fechamento', e.target.value)} /></td>
                        <td className="p-1"><Input type="date" className="w-32 h-8 text-xs" value={v.entrega} onChange={e => updateVenda(i, 'entrega', e.target.value)} /></td>
                        <td className="p-1">
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 w-7 p-0"
                              onClick={() => handleGerarMiniContrato(v)}
                              title="Gerar mini contrato em PDF"
                              type="button"
                            >
                              <FileText className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="destructive" className="h-7 w-7 p-0" onClick={() => removeVenda(i)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                      {/* Parcelas expandidas */}
                      {parcelasAberta === i && parcelas.length > 0 && (
                        <tr key={`parcelas-${v.id}`}>
                          <td colSpan={12} className="p-0">
                            <div className="bg-muted/30 p-3 mx-2 mb-2 rounded-lg">
                              <h4 className="text-xs font-bold text-primary mb-2">Parcelas — {clientes.find(c => c.id === v.clienteId)?.nome || 'Cliente'}</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {parcelas.map((p, pi) => (
                                  <div
                                    key={p.id}
                                    className={`flex items-center justify-between p-2 rounded-lg border text-xs ${
                                      p.pago
                                        ? 'bg-success/10 border-success/30'
                                        : new Date(p.dataVencimento) < new Date()
                                        ? 'bg-destructive/10 border-destructive/30'
                                        : 'bg-card border-border'
                                    }`}
                                  >
                                    <div>
                                      <span className="font-medium">#{pi + 1}</span>
                                      <span className="ml-2">R$ {fmt(p.valor)}</span>
                                      <div className="text-muted-foreground">
                                        Venc: {p.dataVencimento}
                                        {p.pago && p.dataPagamento && <span className="ml-2 text-success">Pago: {p.dataPagamento}</span>}
                                      </div>
                                    </div>
                                    <Button
                                      size="sm" variant={p.pago ? 'default' : 'outline'}
                                      className={`h-7 w-7 p-0 ${p.pago ? 'bg-success hover:bg-success/90' : ''}`}
                                      onClick={() => toggleParcela(i, p.id)}
                                    >
                                      {p.pago ? <Check className="w-3 h-3 text-success-foreground" /> : <X className="w-3 h-3" />}
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-secondary font-bold text-xs">
                  <td className="p-2">Totais</td>
                  <td className="p-2">{fmt(totais.valorProduto)}</td>
                  <td className="p-2">{fmt(totais.totalEntrada)}</td>
                  <td className="p-2"></td>
                  <td className="p-2"></td>
                  <td className="p-2">{fmt(totais.material)}</td>
                  <td className="p-2">{fmt(totais.empresa)}</td>
                  <td className="p-2">{fmt(totais.comissaoVendedor)}</td>
                  <td className="p-2">{fmt(totais.comissaoMarceneiro)}</td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Button onClick={addVenda} className="bg-success hover:bg-success/90 text-success-foreground">
              <Plus className="w-4 h-4 mr-1" /> Adicionar Venda
            </Button>
            <SimuladorDesconto valorTotal={totais.valorProduto} />
          </div>

          {/* Resumo anual */}
          <section>
            <h3 className="text-lg font-bold text-primary mb-3">Resumo Anual ({ano})</h3>
            <div className="bg-card rounded-xl shadow-card border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-secondary">
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Mês</th>
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Vendas (R$)</th>
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Empresa (R$)</th>
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Marceneiro (R$)</th>
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Comissão (R$)</th>
                  </tr>
                </thead>
                <tbody>
                  {resumoAnual.map(r => (
                    <tr key={r.mes} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="p-3 font-medium">{r.mes}</td>
                      <td className="p-3">{fmt(r.vendas)}</td>
                      <td className="p-3">{fmt(r.empresa)}</td>
                      <td className="p-3">{fmt(r.marceneiro)}</td>
                      <td className="p-3">{fmt(r.comissao)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-secondary font-bold">
                    <td className="p-3">Total</td>
                    <td className="p-3">{fmt(totalAnual.vendas)}</td>
                    <td className="p-3">{fmt(totalAnual.empresa)}</td>
                    <td className="p-3">{fmt(totalAnual.marceneiro)}</td>
                    <td className="p-3">{fmt(totalAnual.comissao)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Aba Comissões */}
      {abaAtiva === 'comissoes' && (
        <div className="space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium">Ano:</span>
            <Input type="number" value={ano} onChange={e => setAno(Number(e.target.value))} className="w-24" min={2020} max={2030} />
          </div>

          {comissoesPorProfissional.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhuma comissão registrada no ano selecionado.</p>
          ) : (
            comissoesPorProfissional.map(prof => (
              <section key={prof.id}>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-lg font-bold text-primary">
                    {prof.tipo === 'marceneiro' ? 'Comissões — Marceneiro' : 'Comissões — Vendedor'}: {prof.nome}
                  </h3>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => gerarRecibo(prof, false)}
                    >
                      <FileDown className="w-4 h-4 mr-1" /> Gerar Recibo Completo
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => gerarRecibo(prof, true)}
                    >
                      <Receipt className="w-4 h-4 mr-1" /> Recibo de Pagamento
                    </Button>
                  </div>
                </div>
                <div className="bg-card rounded-xl shadow-card border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-secondary">
                        <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Mês</th>
                        <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Cliente</th>
                        <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Valor Venda (R$)</th>
                        <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Comissão (R$)</th>
                        <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Paga?</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prof.detalhes.map((d, idx) => (
                        <tr key={idx} className="border-b border-border/50 hover:bg-muted/30">
                          <td className="p-3">{d.mes}</td>
                          <td className="p-3">{d.cliente}</td>
                          <td className="p-3">{fmt(d.valorVenda)}</td>
                          <td className={`p-3 font-semibold ${prof.tipo === 'marceneiro' ? 'text-accent' : 'text-success'}`}>{fmt(d.comissao)}</td>
                          <td className="p-3">
                            <Checkbox
                              checked={d.paga}
                              onCheckedChange={() => toggleComissao(d.vendaId, prof.tipo)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-secondary font-bold">
                        <td colSpan={3} className="p-3 text-right">Total</td>
                        <td className={`p-3 ${prof.tipo === 'marceneiro' ? 'text-accent' : 'text-success'}`}>{fmt(prof.total)}</td>
                        <td className="p-3">
                          Pago: {fmt(prof.pago)}<br />
                          Pendente: {fmt(prof.pendente)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* Aba Profissionais */}
      {abaAtiva === 'profissionais' && (
        <div className="space-y-6">
          <div className="bg-card rounded-xl shadow-card border border-border p-4">
            <h3 className="text-lg font-bold text-primary mb-4">Gerenciar Profissionais</h3>
            <div className="flex flex-wrap gap-4 items-end mb-6">
              <div>
                <label className="text-xs font-semibold">Nome</label>
                <Input
                  value={novoProfissionalNome}
                  onChange={e => setNovoProfissionalNome(e.target.value)}
                  placeholder="Nome do profissional"
                  className="w-64"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Tipo</label>
                <select
                  value={novoProfissionalTipo}
                  onChange={e => setNovoProfissionalTipo(e.target.value as 'marceneiro' | 'vendedor')}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="marceneiro">Marceneiro</option>
                  <option value="vendedor">Vendedor</option>
                </select>
              </div>
              <Button onClick={editandoProfissional ? salvarEdicaoProfissional : adicionarProfissional}>
                {editandoProfissional ? <Save className="w-4 h-4 mr-1" /> : <UserPlus className="w-4 h-4 mr-1" />}
                {editandoProfissional ? 'Salvar Edição' : 'Adicionar'}
              </Button>
              {editandoProfissional && (
                <Button variant="outline" onClick={() => { setEditandoProfissional(null); setNovoProfissionalNome(''); }}>
                  Cancelar
                </Button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-secondary">
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Nome</th>
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Tipo</th>
                    <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {profissionais.map(prof => (
                    <tr key={prof.id} className="border-b border-border/50">
                      <td className="p-3">{prof.nome}</td>
                      <td className="p-3 capitalize">{prof.tipo}</td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => editarProfissional(prof)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => removerProfissional(prof.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}