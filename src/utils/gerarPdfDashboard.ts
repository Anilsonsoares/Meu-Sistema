import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Orcamento, Cliente, Venda, MetaVendas } from '@/types/comstilo';
import logoComstilo from '@/assets/logo-comstilo.png';

const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

export function gerarPdfDashboard(
  orcamentos: Orcamento[],
  clientes: Cliente[],
  vendasPorMes: Record<string, Venda[]>,
  metasVendas: MetaVendas,
  ano: number
) {
  const doc = new jsPDF('portrait', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const meses = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));

  // Header
  try { doc.addImage(logoComstilo, 'PNG', 14, 8, 18, 18); } catch {}

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Comstilo Móveis Sob Medida', 36, 16);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('FÁBRICA DE MÓVEIS SOARES LTDA · CNPJ: 14.282.572/0001-15', 36, 22);

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text(`Relatório Anual — ${ano}`, pageWidth / 2, 38, { align: 'center' });

  let y = 48;

  // KPIs
  const dadosMensais = meses.map((mesNum, i) => {
    const chave = `${ano}-${mesNum}`;
    const vendas = vendasPorMes[chave] || [];
    const faturamento = vendas.reduce((s, v) => s + (v.valorProduto || 0), 0);
    const meta = metasVendas[chave] || 0;
    return { nome: MESES[i], faturamento, meta, chave };
  });

  const faturamentoAnual = dadosMensais.reduce((s, d) => s + d.faturamento, 0);
  const metaAnual = dadosMensais.reduce((s, d) => s + d.meta, 0);
  const totalOrcamentos = orcamentos.length;
  const orcAprovados = orcamentos.filter(o => o.versoes[o.versoes.length - 1]?.status === 'Aprovado').length;
  const taxaConversao = totalOrcamentos > 0 ? (orcAprovados / totalOrcamentos * 100) : 0;

  const aprovadosValor = orcamentos.map(o => o.versoes[o.versoes.length - 1]).filter(v => v?.status === 'Aprovado');
  const somaAprovados = aprovadosValor.reduce((acc, v) => acc + (v?.total || 0), 0);
  const ticketMedio = aprovadosValor.length > 0 ? somaAprovados / aprovadosValor.length : 0;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Indicadores Gerais', 14, y);
  y += 6;

  autoTable(doc, {
    startY: y,
    head: [['Indicador', 'Valor']],
    body: [
      ['Faturamento Anual', fmt(faturamentoAnual)],
      ['Meta Anual', metaAnual > 0 ? fmt(metaAnual) : 'Não definida'],
      ['Atingimento da Meta', metaAnual > 0 ? `${(faturamentoAnual / metaAnual * 100).toFixed(1)}%` : '—'],
      ['Total de Orçamentos', String(totalOrcamentos)],
      ['Orçamentos Aprovados', String(orcAprovados)],
      ['Taxa de Conversão', `${taxaConversao.toFixed(1)}%`],
      ['Ticket Médio', fmt(ticketMedio)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60 } },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // Faturamento mensal
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(44, 62, 80);
  doc.text('Faturamento Mensal', 14, y);
  y += 6;

  autoTable(doc, {
    startY: y,
    head: [['Mês', 'Faturamento', 'Meta', '% Atingido']],
    body: dadosMensais.map(d => [
      d.nome,
      fmt(d.faturamento),
      d.meta > 0 ? fmt(d.meta) : '—',
      d.meta > 0 ? `${(d.faturamento / d.meta * 100).toFixed(1)}%` : '—',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // Comissões – CORRIGIDO
  if (y > 240) { doc.addPage(); y = 20; }

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Comissões Anuais', 14, y);
  y += 6;

  let totalMarceneiro = 0, totalVendedor = 0, totalEmpresa = 0;
  dadosMensais.forEach(d => {
    const vendas = vendasPorMes[d.chave] || [];
    vendas.forEach(v => {
      totalMarceneiro += v.comissaoMarceneiro || 0;
      totalVendedor += v.comissaoVendedor || 0;
      totalEmpresa += v.empresa || 0;
    });
  });

  autoTable(doc, {
    startY: y,
    head: [['Tipo', 'Total']],
    body: [
      ['Marceneiro', fmt(totalMarceneiro)],
      ['Vendedor', fmt(totalVendedor)],
      ['Empresa', fmt(totalEmpresa)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60 } },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // Top 5 clientes
  if (y > 240) { doc.addPage(); y = 20; }

  const vendasPorCliente: Record<string, number> = {};
  Object.values(vendasPorMes).forEach(mes => {
    mes.forEach(v => { if (v.clienteId) vendasPorCliente[v.clienteId] = (vendasPorCliente[v.clienteId] || 0) + (v.valorProduto || 0); });
  });
  const topClientes = Object.entries(vendasPorCliente)
    .map(([id, total]) => ({ nome: clientes.find(c => c.id === id)?.nome || 'Desconhecido', total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  if (topClientes.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Top 5 Clientes', 14, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Cliente', 'Total Vendas']],
      body: topClientes.map(c => [c.nome, fmt(c.total)]),
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });
  }

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} — Página ${i}/${pageCount}`, pageWidth / 2, 290, { align: 'center' });
  }

  doc.save(`Relatorio_Dashboard_${ano}.pdf`);
}