import { useState, useMemo, useCallback, useRef } from 'react';
import { ItemOrcamento, Material, Orcamento, Cliente, VersaoOrcamento } from '@/types/comstilo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Save, FileText, FilePlus, Trash2, Pencil, FileDown, Sparkles, Loader2, Copy, History, Check, X, Search, Mail, MessageCircle, ImagePlus, Bookmark, FolderOpen } from 'lucide-react';
import { gerarPdfOrcamento, SimulacaoPdf } from '@/utils/gerarPdfOrcamento';
import { SimuladorDesconto } from './SimuladorDesconto';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { calcularResumoOrcamento } from '@/utils/orcamentoCalculos';

interface OrcamentosProps {
  materiais: Material[];
  setMateriais: (fn: (prev: Material[]) => Material[]) => void;
  orcamentos: Orcamento[];
  setOrcamentos: (fn: (prev: Orcamento[]) => Orcamento[]) => void;
  clientes: Cliente[];
}

const AMBIENTES_PADRAO = ['Cozinha', 'Sala / Estar', 'Quarto', 'Banheiro', 'Lavanderia / Área', 'Escritório', 'Varanda', 'Closet'];

export function Orcamentos({ materiais, setMateriais, orcamentos, setOrcamentos, clientes }: OrcamentosProps) {
  const [itens, setItens] = useState<ItemOrcamento[]>([]);
  const [clienteId, setClienteId] = useState('');
  const [clienteNome, setClienteNome] = useState('');
  const [clienteTel, setClienteTel] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  const [descricao, setDescricao] = useState('');
  const [status, setStatus] = useState<VersaoOrcamento['status']>('Em elaboração');
  const [formaPagamento, setFormaPagamento] = useState('Entrada de 40%, restante em até 10x no cartão ou boleto');
  const [percEmpresa, setPercEmpresa] = useState(20);
  const [percMarceneiro, setPercMarceneiro] = useState(10);
  const [percVendedor, setPercVendedor] = useState(5);
  const [percDesconto, setPercDesconto] = useState(0);
  const [materialId, setMaterialId] = useState('');
  const [quantidade, setQuantidade] = useState(1);
  const [ambiente, setAmbiente] = useState('Cozinha');
  const [ambienteCustom, setAmbienteCustom] = useState(false);
  const [descItem, setDescItem] = useState('');
  
  // Controle de Edição e Versões
  const [orcamentoAtual, setOrcamentoAtual] = useState<string | null>(null);
  const [versaoAtualIndex, setVersaoAtualIndex] = useState<number>(0);
  
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  const [buscaHistorico, setBuscaHistorico] = useState('');
  const [showMateriais, setShowMateriais] = useState(false);
  const [novoMatNome, setNovoMatNome] = useState('');
  const [novoMatCat, setNovoMatCat] = useState('');
  const [novoMatValor, setNovoMatValor] = useState('');
  const [enhancingDesc, setEnhancingDesc] = useState(false);
  const [simulacaoDados, setSimulacaoDados] = useState<SimulacaoPdf | null>(null);

  // Estado para edição inline de itens
  const [editandoItemId, setEditandoItemId] = useState<string | null>(null);
  const [editQtd, setEditQtd] = useState<number>(0);
  const [editDesc, setEditDesc] = useState('');

  // Estado para busca/filtro de materiais
  const [buscaMaterial, setBuscaMaterial] = useState('');

  // Estado para imagens por ambiente
  const [imagensAmbiente, setImagensAmbiente] = useState<Record<string, string[]>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Estado para modelos/templates de orçamento
  const [modelosOrcamento, setModelosOrcamento] = useState<{ nome: string; itens: ItemOrcamento[]; percEmpresa: number; percMarceneiro: number; percVendedor: number; percDesconto: number; formaPagamento: string }[]>(() => {
    try {
      const saved = localStorage.getItem('modelos_orcamento');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [nomeModelo, setNomeModelo] = useState('');
  const [showModelos, setShowModelos] = useState(false);

  const handleSimulacaoChange = useCallback((dados: { entradaValor: number; entradaPerc: number; opcoes: { nome: string; desconto: number }[] }) => {
    setSimulacaoDados({
      entradaValor: dados.entradaValor,
      entradaPerc: dados.entradaPerc,
      opcoes: dados.opcoes.map(o => ({ nome: o.nome, desconto: o.desconto })),
    });
  }, []);

  const enhanceDescription = async () => {
    if (!descItem.trim()) { toast.error('Digite uma descrição primeiro'); return; }
    setEnhancingDesc(true);
    try {
      const { data, error } = await supabase.functions.invoke('enhance-description', {
        body: { description: descItem },
      });
      if (error) throw error;
      if (data?.enhanced) {
        setDescItem(data.enhanced);
        toast.success('Descrição melhorada com IA!');
      }
    } catch (e) {
      console.error(e);
      toast.error('Erro ao melhorar descrição');
    } finally {
      setEnhancingDesc(false);
    }
  };

  const {
    totalMaterial,
    totalEmpresa,
    totalMarceneiro,
    totalVendedor,
    subtotal,
    valorDesconto,
    totalFinal,
    acrescimosTotais,
  } = calcularResumoOrcamento({
    itens,
    percEmpresa,
    percMarceneiro,
    percVendedor,
    percDesconto,
  });

  // Materiais filtrados pela busca
  const materiaisFiltrados = useMemo(() => {
    const termo = buscaMaterial.trim().toLowerCase();
    if (termo.length === 0) return materiais;
    return materiais.filter(m =>
      m.nome.toLowerCase().includes(termo) ||
      m.categoria.toLowerCase().includes(termo)
    );
  }, [materiais, buscaMaterial]);

  const addItem = () => {
    if (!materialId) { toast.error('Selecione um material'); return; }
    if (quantidade <= 0) { toast.error('Quantidade deve ser maior que 0'); return; }
    const mat = materiais.find(m => m.id === materialId);
    if (!mat) return;
    const newItem: ItemOrcamento = {
      id: String(Date.now() + Math.random()),
      ambiente,
      nome: mat.nome,
      categoria: mat.categoria,
      descricaoItem: descItem,
      quantidade,
      custo: quantidade * mat.valor,
      descricaoAmbiente: '',
    };
    setItens(prev => [...prev, newItem]);
    setDescItem('');
    setMaterialId('');
    setQuantidade(1);
    setBuscaMaterial('');
    toast.success('Item adicionado!');
  };

  const removeItem = (id: string) => {
    setItens(prev => prev.filter(i => i.id !== id));
  };

  // Edição inline: iniciar edição de um item
  const iniciarEdicaoItem = (item: ItemOrcamento) => {
    setEditandoItemId(item.id);
    setEditQtd(item.quantidade);
    setEditDesc(item.descricaoItem || '');
  };

  // Edição inline: confirmar edição
  const confirmarEdicaoItem = (itemId: string) => {
    if (editQtd <= 0) { toast.error('Quantidade deve ser maior que 0'); return; }
    setItens(prev => prev.map(item => {
      if (item.id === itemId) {
        const precoUnitario = item.custo / item.quantidade;
        return {
          ...item,
          quantidade: editQtd,
          custo: editQtd * precoUnitario,
          descricaoItem: editDesc,
        };
      }
      return item;
    }));
    setEditandoItemId(null);
    toast.success('Item atualizado!');
  };

  // Edição inline: cancelar edição
  const cancelarEdicaoItem = () => {
    setEditandoItemId(null);
  };

  // Imagens por ambiente: adicionar imagem
  const adicionarImagemAmbiente = (amb: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) {
        toast.error('Apenas imagens são permitidas');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Imagem muito grande (máx 5MB)');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setImagensAmbiente(prev => ({
          ...prev,
          [amb]: [...(prev[amb] || []), dataUrl],
        }));
        toast.success('Imagem adicionada!');
      };
      reader.readAsDataURL(file);
    });
  };

  // Imagens por ambiente: remover imagem
  const removerImagemAmbiente = (amb: string, idx: number) => {
    setImagensAmbiente(prev => ({
      ...prev,
      [amb]: (prev[amb] || []).filter((_, i) => i !== idx),
    }));
  };

  // Enviar orçamento por WhatsApp
  const enviarWhatsApp = (orcamento: Orcamento) => {
    const v = orcamento.versoes[orcamento.versoes.length - 1];
    const telefone = v.cliente?.telefone?.replace(/\D/g, '') || '';
    
    const ambientes = v.itens.reduce<Record<string, { itens: string[]; total: number }>>((acc, item) => {
      if (!acc[item.ambiente]) acc[item.ambiente] = { itens: [], total: 0 };
      acc[item.ambiente].itens.push(`  - ${item.nome} (${item.quantidade}x): R$ ${item.custo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
      acc[item.ambiente].total += item.custo;
      return acc;
    }, {});

    let mensagem = `*ORÇAMENTO ${orcamento.numero}*\n`;
    mensagem += `Cliente: ${v.cliente?.nome || ''}\n`;
    mensagem += `Data: ${v.data}\n`;
    mensagem += `Status: ${v.status}\n\n`;

    Object.entries(ambientes).forEach(([amb, dados]) => {
      mensagem += `*${amb}*\n`;
      dados.itens.forEach(item => { mensagem += `${item}\n`; });
      mensagem += `Subtotal: R$ ${dados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n\n`;
    });

    mensagem += `*VALOR TOTAL: R$ ${(v.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}*\n`;
    if (v.desconto && v.desconto > 0) {
      mensagem += `Desconto: ${v.desconto}%\n`;
    }
    mensagem += `\nForma de pagamento: ${v.formaPagamento || ''}`;
    if (v.descricao) {
      mensagem += `\n\nDescrição: ${v.descricao}`;
    }

    const url = telefone
      ? `https://wa.me/55${telefone}?text=${encodeURIComponent(mensagem)}`
      : `https://wa.me/?text=${encodeURIComponent(mensagem)}`;
    
    window.open(url, '_blank');
    toast.success('Abrindo WhatsApp...');
  };

  // Enviar orçamento por E-mail
  const enviarEmail = (orcamento: Orcamento) => {
    const v = orcamento.versoes[orcamento.versoes.length - 1];
    const email = v.cliente?.email || '';
    
    const assunto = `Orçamento ${orcamento.numero} - ${v.cliente?.nome || 'Cliente'}`;
    
    let corpo = `ORÇAMENTO ${orcamento.numero}\n`;
    corpo += `Cliente: ${v.cliente?.nome || ''}\n`;
    corpo += `Data: ${v.data}\n`;
    corpo += `Status: ${v.status}\n\n`;

    const ambientes = v.itens.reduce<Record<string, { itens: string[]; total: number }>>((acc, item) => {
      if (!acc[item.ambiente]) acc[item.ambiente] = { itens: [], total: 0 };
      acc[item.ambiente].itens.push(`  - ${item.nome} (${item.quantidade}x): R$ ${item.custo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
      acc[item.ambiente].total += item.custo;
      return acc;
    }, {});

    Object.entries(ambientes).forEach(([amb, dados]) => {
      corpo += `${amb}\n`;
      dados.itens.forEach(item => { corpo += `${item}\n`; });
      corpo += `Subtotal: R$ ${dados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n\n`;
    });

    corpo += `VALOR TOTAL: R$ ${(v.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n`;
    if (v.desconto && v.desconto > 0) {
      corpo += `Desconto: ${v.desconto}%\n`;
    }
    corpo += `\nForma de pagamento: ${v.formaPagamento || ''}`;
    if (v.descricao) {
      corpo += `\n\nDescrição: ${v.descricao}`;
    }

    const url = `mailto:${email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
    window.open(url, '_blank');
    toast.success('Abrindo cliente de e-mail...');
  };

  // Modelos de orçamento: salvar modelo
  const salvarModelo = () => {
    if (!nomeModelo.trim()) { toast.error('Informe o nome do modelo'); return; }
    if (itens.length === 0) { toast.error('Adicione itens antes de salvar o modelo'); return; }
    const novoModelo = {
      nome: nomeModelo.trim(),
      itens: itens.map(i => ({ ...i })),
      percEmpresa,
      percMarceneiro,
      percVendedor,
      percDesconto,
      formaPagamento,
    };
    const novosModelos = [...modelosOrcamento, novoModelo];
    setModelosOrcamento(novosModelos);
    localStorage.setItem('modelos_orcamento', JSON.stringify(novosModelos));
    setNomeModelo('');
    toast.success(`Modelo "${novoModelo.nome}" salvo com sucesso!`);
  };

  // Modelos de orçamento: carregar modelo
  const carregarModelo = (idx: number) => {
    const modelo = modelosOrcamento[idx];
    if (!modelo) return;
    setItens(modelo.itens.map(i => ({ ...i, id: String(Date.now() + Math.random()) })));
    setPercEmpresa(modelo.percEmpresa);
    setPercMarceneiro(modelo.percMarceneiro);
    setPercVendedor(modelo.percVendedor);
    setPercDesconto(modelo.percDesconto);
    setFormaPagamento(modelo.formaPagamento);
    toast.success(`Modelo "${modelo.nome}" carregado! Edite os itens e salve o orçamento.`);
  };

  // Modelos de orçamento: excluir modelo
  const excluirModelo = (idx: number) => {
    if (!confirm(`Excluir o modelo "${modelosOrcamento[idx]?.nome}"?`)) return;
    const novosModelos = modelosOrcamento.filter((_, i) => i !== idx);
    setModelosOrcamento(novosModelos);
    localStorage.setItem('modelos_orcamento', JSON.stringify(novosModelos));
    toast.success('Modelo excluído');
  };

  const groupedItems = useMemo(() => {
    return itens.reduce<Record<string, ItemOrcamento[]>>((acc, item) => {
      (acc[item.ambiente] = acc[item.ambiente] || []).push(item);
      return acc;
    }, {});
  }, [itens]);

  const generateNumber = () => {
    const ano = new Date().getFullYear();
    const prefixo = `${ano}-`;
    const existing = orcamentos.filter(o => o.numero?.startsWith(prefixo));
    let max = 0;
    existing.forEach(o => {
      const parts = o.numero.split('-');
      if (parts.length === 2) {
        const num = parseInt(parts[1], 10);
        if (!isNaN(num) && num > max) max = num;
      }
    });
    return `${ano}-${String(max + 1).padStart(3, '0')}`;
  };

  // Lógica principal de salvamento (Suporta atualizar a versão atual ou criar uma nova)
  const saveBudget = (isNovaVersao = false) => {
    if (!clienteNome.trim()) { toast.error('Informe o nome do cliente'); return; }
    if (itens.length === 0) { toast.error('Adicione pelo menos um item'); return; }

    const versao: VersaoOrcamento = {
      data: new Date().toLocaleDateString('pt-BR'),
      cliente: { nome: clienteNome, cpf: '', rg: '', telefone: clienteTel, email: clienteEmail, cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '' },
      descricao,
      formaPagamento,
      status,
      totalMaterial,
      totalEmpresa,
      totalMarceneiro,
      totalVendedor,
      percMarceneiro,
      percVendedor,
      percEmpresa,
      desconto: percDesconto,
      valorDesconto,
      total: totalFinal,
      itens: [...itens],
    };

    if (orcamentoAtual) {
      setOrcamentos(prev => prev.map(o => {
        if (o.numero === orcamentoAtual) {
          if (isNovaVersao) {
            return { ...o, versoes: [...o.versoes, versao] };
          } else {
            const novasVersoes = [...o.versoes];
            novasVersoes[versaoAtualIndex] = versao;
            return { ...o, versoes: novasVersoes };
          }
        }
        return o;
      }));

      if (isNovaVersao) {
        const orcamentoExistente = orcamentos.find(o => o.numero === orcamentoAtual);
        if (orcamentoExistente) {
          setVersaoAtualIndex(orcamentoExistente.versoes.length);
        }
        toast.success(`Nova versão salva para o orçamento ${orcamentoAtual}!`);
      } else {
        toast.success(`Versão ${versaoAtualIndex + 1} do orçamento ${orcamentoAtual} atualizada!`);
      }
    } else {
      const num = generateNumber();
      setOrcamentos(prev => [...prev, { numero: num, versoes: [versao] }]);
      setOrcamentoAtual(num);
      setVersaoAtualIndex(0);
      toast.success(`Orçamento ${num} criado!`);
    }
  };

  // Salva um NOVO orçamento (número diferente) mantendo os dados do mesmo cliente
  const salvarNovoOrcamentoMesmoCliente = () => {
    if (!clienteNome.trim()) { toast.error('Informe o nome do cliente'); return; }
    if (itens.length === 0) { toast.error('Adicione pelo menos um item'); return; }

    const versao: VersaoOrcamento = {
      data: new Date().toLocaleDateString('pt-BR'),
      cliente: { nome: clienteNome, cpf: '', rg: '', telefone: clienteTel, email: clienteEmail, cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '' },
      descricao,
      formaPagamento,
      status,
      totalMaterial,
      totalEmpresa,
      totalMarceneiro,
      totalVendedor,
      percMarceneiro,
      percVendedor,
      percEmpresa,
      desconto: percDesconto,
      valorDesconto,
      total: totalFinal,
      itens: [...itens],
    };

    const num = generateNumber();
    setOrcamentos(prev => [...prev, { numero: num, versoes: [versao] }]);
    setOrcamentoAtual(num);
    setVersaoAtualIndex(0);
    setItens([]);
    setDescricao('');
    setFormaPagamento('Entrada de 40%, restante em até 10x no cartão ou boleto');
    setStatus('Em elaboração');
    setPercEmpresa(20);
    setPercMarceneiro(10);
    setPercVendedor(5);
    setPercDesconto(0);
    toast.success(`Novo orçamento ${num} salvo para o cliente ${clienteNome}! Agora você pode montar outro orçamento.`);
  };

  const newBudget = () => {
    setItens([]);
    setOrcamentoAtual(null);
    setVersaoAtualIndex(0);
    setClienteId('');
    setClienteNome('');
    setClienteTel('');
    setClienteEmail('');
    setDescricao('');
    setFormaPagamento('Entrada de 40%, restante em até 10x no cartão ou boleto');
    setStatus('Em elaboração');
    setPercEmpresa(20);
    setPercMarceneiro(10);
    setPercVendedor(5);
    setPercDesconto(0);
    setImagensAmbiente({});
  };

  // Modificado para carregar uma versão específica
  const loadBudget = (idx: number, vIdx?: number) => {
    const o = orcamentos[idx];
    if (!o) return;
    
    const targetVersaoIndex = vIdx !== undefined ? vIdx : o.versoes.length - 1;
    const v = o.versoes[targetVersaoIndex];
    
    setOrcamentoAtual(o.numero);
    setVersaoAtualIndex(targetVersaoIndex);
    
    setClienteNome(v.cliente?.nome || '');
    setClienteTel(v.cliente?.telefone || '');
    setClienteEmail(v.cliente?.email || '');
    setDescricao(v.descricao || '');
    setFormaPagamento(v.formaPagamento || 'Entrada de 40%, restante em até 10x no cartão ou boleto');
    setStatus(v.status);
    setPercEmpresa(v.percEmpresa);
    setPercMarceneiro(v.percMarceneiro);
    setPercVendedor(v.percVendedor);
    setPercDesconto(v.desconto || 0);
    setItens(v.itens.map(i => ({ ...i })));
    
    toast.success(`Orçamento ${o.numero} (Versão ${targetVersaoIndex + 1}) carregado`);
  };

  // Duplicar orçamento: cria um novo orçamento com os mesmos dados de um existente
  const duplicarOrcamento = (idx: number) => {
    const o = orcamentos[idx];
    if (!o) return;
    const v = o.versoes[o.versoes.length - 1];

    setClienteNome(v.cliente?.nome || '');
    setClienteTel(v.cliente?.telefone || '');
    setClienteEmail(v.cliente?.email || '');
    setDescricao(v.descricao || '');
    setFormaPagamento(v.formaPagamento || 'Entrada de 40%, restante em até 10x no cartão ou boleto');
    setStatus('Em elaboração');
    setPercEmpresa(v.percEmpresa);
    setPercMarceneiro(v.percMarceneiro);
    setPercVendedor(v.percVendedor);
    setPercDesconto(v.desconto || 0);
    setItens(v.itens.map(i => ({ ...i, id: String(Date.now() + Math.random()) })));

    setOrcamentoAtual(null);
    setVersaoAtualIndex(0);

    toast.success(`Orçamento ${o.numero} duplicado! Edite e salve como novo orçamento.`);
  };

  const deleteBudget = (idx: number) => {
    if (!confirm('Excluir este orçamento e TODAS as suas versões?')) return;
    setOrcamentos(prev => prev.filter((_, i) => i !== idx));
    if (orcamentos[idx]?.numero === orcamentoAtual) {
      newBudget();
    }
    toast.success('Orçamento excluído');
  };

  const handleClienteSelect = (id: string) => {
    setClienteId(id);
    const cli = clientes.find(c => c.id === id);
    if (cli) {
      setClienteNome(cli.nome);
      setClienteTel(cli.telefone);
      setClienteEmail(cli.email);
    }
  };

  const saveMaterial = () => {
    if (!novoMatNome.trim()) { toast.error('Nome do material obrigatório'); return; }
    const valor = parseFloat(novoMatValor.replace(',', '.'));
    if (!valor || valor <= 0) { toast.error('Valor inválido'); return; }
    setMateriais(prev => [...prev, { id: String(Date.now()), nome: novoMatNome, categoria: novoMatCat || 'Geral', valor }]);
    setNovoMatNome('');
    setNovoMatCat('');
    setNovoMatValor('');
    toast.success('Material salvo!');
  };

  const filteredOrcamentos = orcamentos.filter(o => {
    const v = o.versoes[o.versoes.length - 1];
    const matchStatus = filtroStatus === 'Todos' || v?.status === filtroStatus;
    const termo = buscaHistorico.trim().toLowerCase();
    const matchBusca = termo.length === 0
      || o.numero.toLowerCase().includes(termo)
      || (v?.cliente?.nome || '').toLowerCase().includes(termo);

    return matchStatus && matchBusca;
  });

  const statusColor = (s: string) => {
    if (s.includes('elaboração')) return 'bg-warning/20 text-warning';
    if (s.includes('Enviado')) return 'bg-accent/20 text-accent';
    if (s.includes('Aprovado')) return 'bg-success/20 text-success';
    if (s.includes('Perdido')) return 'bg-destructive/20 text-destructive';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <div className="animate-fade-in space-y-6">
      
      {/* SELETOR DE VERSÕES (Só aparece se um orçamento já salvo estiver carregado) */}
      {orcamentoAtual && (
        <div className="flex items-center justify-between bg-primary/10 border border-primary/20 rounded-xl p-4 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <History className="text-primary w-5 h-5" />
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Editando Orçamento</p>
              <h3 className="font-bold text-lg text-primary">{orcamentoAtual}</h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-semibold text-primary">Versão em uso:</label>
            <select
              value={versaoAtualIndex}
              onChange={(e) => {
                const newIdx = Number(e.target.value);
                const oIdx = orcamentos.findIndex(o => o.numero === orcamentoAtual);
                if (oIdx >= 0) loadBudget(oIdx, newIdx);
              }}
              className="h-9 rounded-md border border-primary/30 bg-background px-3 font-semibold text-sm"
            >
              {orcamentos.find(o => o.numero === orcamentoAtual)?.versoes.map((v, i) => (
                <option key={i} value={i}>
                  Versão {i + 1} - {v.data} ({v.status})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Cliente Form */}
      <section>
        <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">
          Dados do Cliente / Orçamento
        </h2>
        <div className="bg-card rounded-xl p-5 shadow-card border border-border">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
              <label className="text-xs font-semibold">Cliente cadastrado</label>
              <select value={clienteId} onChange={e => handleClienteSelect(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Selecione um cliente...</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold">Nome *</label>
              <Input value={clienteNome} onChange={e => setClienteNome(e.target.value)} placeholder="Nome do cliente" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold">Telefone</label>
              <Input value={clienteTel} onChange={e => setClienteTel(e.target.value)} placeholder="(47) 99999-9999" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold">E-mail</label>
              <Input value={clienteEmail} onChange={e => setClienteEmail(e.target.value)} placeholder="email@exemplo.com" />
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
              <label className="text-xs font-semibold">Descrição do Projeto</label>
              <textarea
                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
                placeholder="Resumo geral do projeto..."
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as VersaoOrcamento['status'])} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option>Em elaboração</option>
                <option>Enviado</option>
                <option>Aprovado</option>
                <option>Perdido</option>
              </select>
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-xs font-semibold">Forma de Pagamento</label>
              <Input value={formaPagamento} onChange={e => setFormaPagamento(e.target.value)} placeholder="Ex: Entrada de 40%, restante em 10x" />
            </div>
          </div>
        </div>
      </section>

      {/* MODELOS / TEMPLATES DE ORÇAMENTO */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Button variant="outline" onClick={() => setShowModelos(!showModelos)} className="gap-1">
            <Bookmark className="w-4 h-4" /> {showModelos ? 'Ocultar' : 'Modelos de Orçamento'}
          </Button>
          {modelosOrcamento.length > 0 && !showModelos && (
            <span className="text-xs text-muted-foreground">({modelosOrcamento.length} modelo{modelosOrcamento.length > 1 ? 's' : ''} salvo{modelosOrcamento.length > 1 ? 's' : ''})</span>
          )}
        </div>
        {showModelos && (
          <div className="bg-card rounded-xl p-5 shadow-card border border-border animate-fade-in space-y-4">
            {/* Salvar novo modelo */}
            <div className="flex flex-col sm:flex-row gap-2 items-end">
              <div className="flex flex-col gap-1 flex-1">
                <label className="text-xs font-semibold">Nome do modelo</label>
                <Input
                  value={nomeModelo}
                  onChange={e => setNomeModelo(e.target.value)}
                  placeholder="Ex: Cozinha Padrão, Closet Completo, Banheiro Premium..."
                />
              </div>
              <Button onClick={salvarModelo} className="bg-accent hover:bg-accent/90 text-accent-foreground shrink-0">
                <Save className="w-4 h-4 mr-1" /> Salvar Modelo Atual
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Salva os itens atuais do orçamento como um modelo reutilizável. Ao carregar, os itens substituem os atuais.</p>

            {/* Lista de modelos salvos */}
            {modelosOrcamento.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum modelo salvo ainda. Monte um orçamento e salve como modelo.</p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Modelos salvos ({modelosOrcamento.length})</p>
                {modelosOrcamento.map((modelo, idx) => {
                  const ambientesModelo = [...new Set(modelo.itens.map(i => i.ambiente))];
                  const totalItens = modelo.itens.length;
                  const totalValor = modelo.itens.reduce((sum, i) => sum + i.custo, 0);
                  return (
                    <div key={idx} className="flex items-center justify-between bg-muted/30 rounded-lg p-3 border border-border/50 hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <p className="font-semibold text-sm text-primary">{modelo.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {totalItens} ite{totalItens > 1 ? 'ns' : 'm'} | {ambientesModelo.join(', ')} | Material: R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => carregarModelo(idx)} title="Carregar este modelo" className="text-accent border-accent/50 hover:bg-accent/10">
                          <FolderOpen className="w-3 h-3 mr-1" /> Usar
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => excluirModelo(idx)} title="Excluir modelo">
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Add Items — COM BUSCA DE MATERIAIS */}
      <section>
        <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">
          Itens do Orçamento
        </h2>
        <div className="bg-card rounded-xl p-5 shadow-card border border-border">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="flex flex-col gap-1 lg:col-span-2">
              <label className="text-xs font-semibold">Material</label>
              <div className="relative">
                <div className="flex items-center gap-1 mb-1">
                  <Search className="w-3 h-3 text-muted-foreground" />
                  <Input
                    value={buscaMaterial}
                    onChange={e => setBuscaMaterial(e.target.value)}
                    placeholder="Buscar material por nome ou categoria..."
                    className="h-8 text-xs"
                  />
                  {buscaMaterial && (
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0" onClick={() => setBuscaMaterial('')}>
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                </div>
                <select value={materialId} onChange={e => setMaterialId(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="">Selecione... ({materiaisFiltrados.length} materiais)</option>
                  {materiaisFiltrados.map((m) => (
                    <option key={m.id} value={m.id}>{m.nome} ({m.categoria}) — R$ {m.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold">Quantidade</label>
              <Input type="number" min={0.01} step={0.01} value={quantidade} onChange={e => setQuantidade(Number(e.target.value))} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold">Ambiente</label>
              {ambienteCustom ? (
                <div className="flex gap-1">
                  <Input value={ambiente} onChange={e => setAmbiente(e.target.value)} placeholder="Nome do ambiente" autoFocus />
                  <Button variant="outline" size="sm" className="shrink-0" onClick={() => setAmbienteCustom(false)}>Lista</Button>
                </div>
              ) : (
                <div className="flex gap-1">
                  <select value={ambiente} onChange={e => {
                    if (e.target.value === '__custom__') {
                      setAmbiente('');
                      setAmbienteCustom(true);
                    } else {
                      setAmbiente(e.target.value);
                    }
                  }} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    {AMBIENTES_PADRAO.map(a => <option key={a} value={a}>{a}</option>)}
                    <option value="__custom__">✏️ Personalizar...</option>
                  </select>
                </div>
              )}
            </div>
            <Button onClick={addItem} className="bg-accent hover:bg-accent/90 text-accent-foreground">
              <Plus className="w-4 h-4 mr-1" /> Adicionar
            </Button>
          </div>
          <div className="mt-3">
            <div className="flex gap-2 items-start">
              <textarea
                value={descItem}
                onChange={e => setDescItem(e.target.value)}
                placeholder="Descrição do item (opcional)"
                spellCheck={false}
                lang="pt-BR"
                className="flex min-h-[60px] flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={enhanceDescription}
                disabled={enhancingDesc || !descItem.trim()}
                title="Melhorar descrição com IA"
                className="shrink-0 mt-1"
              >
                {enhancingDesc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Items grouped by ambiente — COM EDIÇÃO INLINE E IMAGENS */}
      {Object.entries(groupedItems).map(([amb, items]) => {
        const custoAmb = items.reduce((sum, i) => sum + i.custo, 0);
        const proporcao = totalMaterial > 0 ? custoAmb / totalMaterial : 0;
        const totalAmb = custoAmb + proporcao * acrescimosTotais;
        const imagens = imagensAmbiente[amb] || [];
        return (
          <div key={amb} className="bg-card rounded-xl shadow-card border border-border overflow-hidden">
            <div className="px-5 py-3 bg-accent/5 border-l-4 border-accent flex items-center justify-between">
              <h3 className="font-bold text-primary">{amb}</h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => fileInputRefs.current[amb]?.click()}
                  title="Adicionar imagem de referência"
                >
                  <ImagePlus className="w-3 h-3 mr-1" /> Foto
                </Button>
                <input
                  ref={el => { fileInputRefs.current[amb] = el; }}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={e => adicionarImagemAmbiente(amb, e.target.files)}
                />
              </div>
            </div>

            {/* Galeria de imagens do ambiente */}
            {imagens.length > 0 && (
              <div className="px-5 py-3 bg-muted/30 border-b border-border/50">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Referências visuais ({imagens.length})</p>
                <div className="flex gap-2 flex-wrap">
                  {imagens.map((img, imgIdx) => (
                    <div key={imgIdx} className="relative group">
                      <img
                        src={img}
                        alt={`Ref ${amb} ${imgIdx + 1}`}
                        className="w-20 h-20 object-cover rounded-lg border border-border shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => window.open(img, '_blank')}
                        title="Clique para ampliar"
                      />
                      <button
                        onClick={() => removerImagemAmbiente(amb, imgIdx)}
                        className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                        title="Remover imagem"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <table className="w-full text-sm">
              <thead>
                <tr className="bg-secondary">
                  <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Material</th>
                  <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground w-24">Qtd</th>
                  <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground w-28">Unitário</th>
                  <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground w-28">Total</th>
                  <th className="p-3 w-24"></th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-b border-border/50">
                    <td className="p-3">
                      <span className="font-medium">{item.nome}</span>
                      {editandoItemId === item.id ? (
                        <textarea
                          value={editDesc}
                          onChange={e => setEditDesc(e.target.value)}
                          placeholder="Descrição do item (opcional)"
                          className="block w-full mt-1 rounded-md border border-input bg-background px-2 py-1 text-xs min-h-[40px]"
                        />
                      ) : (
                        <>
                          {item.descricaoItem && <span className="block text-xs text-muted-foreground">{item.descricaoItem}</span>}
                        </>
                      )}
                      <span className="block text-xs text-muted-foreground/60">{item.categoria}</span>
                    </td>
                    <td className="p-3">
                      {editandoItemId === item.id ? (
                        <Input
                          type="number"
                          min={0.01}
                          step={0.01}
                          value={editQtd}
                          onChange={e => setEditQtd(Number(e.target.value))}
                          className="w-20 h-8 text-sm"
                        />
                      ) : (
                        item.quantidade
                      )}
                    </td>
                    <td className="p-3">R$ {(item.custo / item.quantidade).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 font-semibold">
                      {editandoItemId === item.id
                        ? `R$ ${(editQtd * (item.custo / item.quantidade)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : `R$ ${item.custo.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      }
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        {editandoItemId === item.id ? (
                          <>
                            <Button size="sm" variant="outline" onClick={() => confirmarEdicaoItem(item.id)} title="Confirmar edição" className="text-success border-success/50 hover:bg-success/10">
                              <Check className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={cancelarEdicaoItem} title="Cancelar edição">
                              <X className="w-3 h-3" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button size="sm" variant="outline" onClick={() => iniciarEdicaoItem(item)} title="Editar item">
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => removeItem(item.id)} title="Remover item">
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-3 flex justify-between items-center bg-success/5 border-t border-success/20">
              <span className="text-sm text-muted-foreground">Materiais: R$ {custoAmb.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className="font-bold text-success">Total: R$ {totalAmb.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        );
      })}

      {/* Financial Summary */}
      <section>
        <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">Resumo Financeiro</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          {[
            { label: 'Empresa', perc: percEmpresa, setPerc: setPercEmpresa, valor: totalEmpresa },
            { label: 'Marceneiro', perc: percMarceneiro, setPerc: setPercMarceneiro, valor: totalMarceneiro },
            { label: 'Vendedor', perc: percVendedor, setPerc: setPercVendedor, valor: totalVendedor },
          ].map(p => (
            <div key={p.label} className="bg-card rounded-xl p-4 shadow-card border border-border text-center">
              <label className="block text-sm font-bold text-primary mb-2">{p.label}</label>
              <Input type="number" min={0} max={100} step={0.1} value={p.perc}
                onChange={e => p.setPerc(Number(e.target.value))}
                className="text-center text-lg font-bold mb-2"
              />
              <div className="text-success font-semibold border-t border-dashed border-border pt-2">
                R$ {p.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          ))}
        </div>

        {/* Desconto */}
        <div className="bg-card rounded-xl p-4 shadow-card border border-border mb-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-sm font-bold text-primary">Desconto (%)</label>
              <Input type="number" min={0} max={100} step={0.1} value={percDesconto}
                onChange={e => setPercDesconto(Number(e.target.value))}
                className="w-24 text-center text-lg font-bold"
              />
            </div>
            {percDesconto > 0 && (
              <div className="text-right">
                <span className="text-sm text-muted-foreground line-through mr-3">R$ {subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="text-destructive font-semibold">- R$ {valorDesconto.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>
        </div>

        <div className="bg-success/5 rounded-xl p-5 border-2 border-success/20 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-2xl sm:text-3xl font-extrabold text-success">
              VALOR TOTAL: R$ {totalFinal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            
            {/* BOTÕES DE SALVAMENTO */}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => saveBudget(false)} className="bg-success hover:bg-success/90 text-success-foreground">
                <Save className="w-4 h-4 mr-1" /> {orcamentoAtual ? `Atualizar Versão ${versaoAtualIndex + 1}` : 'Salvar Orçamento'}
              </Button>
              
              {orcamentoAtual && (
                <Button onClick={() => saveBudget(true)} variant="secondary" className="bg-blue-600 hover:bg-blue-700 text-white border-0">
                  <Copy className="w-4 h-4 mr-1" /> Criar Nova Versão
                </Button>
              )}
              
              <Button onClick={salvarNovoOrcamentoMesmoCliente} variant="secondary" className="bg-orange-600 hover:bg-orange-700 text-white border-0">
                <FilePlus className="w-4 h-4 mr-1" /> Salvar Novo Orçamento (Mesmo Cliente)
              </Button>
              
              <Button variant="outline" onClick={newBudget}>
                <FilePlus className="w-4 h-4 mr-1" /> Novo
              </Button>
            </div>
          </div>
          <SimuladorDesconto valorTotal={totalFinal} onDadosChange={handleSimulacaoChange} />
        </div>
      </section>

      {/* Histórico */}
      <section>
        <h2 className="text-xl font-bold text-primary mb-4 pb-2 border-b-2 border-accent">Histórico de Orçamentos</h2>
        <div className="flex flex-wrap gap-2 items-center mb-3">
          <label className="text-xs font-medium text-muted-foreground">Filtrar:</label>
          <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
            <option>Todos</option>
            <option>Em elaboração</option>
            <option>Enviado</option>
            <option>Aprovado</option>
            <option>Perdido</option>
          </select>
          <Input
            value={buscaHistorico}
            onChange={e => setBuscaHistorico(e.target.value)}
            placeholder="Buscar por número ou cliente"
            className="h-9 w-full sm:w-72"
          />
        </div>
        <div className="bg-card rounded-xl shadow-card border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-secondary">
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Nº</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Data</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Cliente</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Status</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Valor (Última)</th>
                <th className="p-3 text-left text-xs font-bold uppercase text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrcamentos.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Nenhum orçamento encontrado</td></tr>
              ) : filteredOrcamentos.map((o) => {
                const realIdx = orcamentos.indexOf(o);
                const v = o.versoes[o.versoes.length - 1];
                return (
                  <tr key={o.numero} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="p-3 font-medium">
                      {o.numero}
                      {o.versoes.length > 1 && (
                         <span className="ml-2 px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold" title={`${o.versoes.length} versões disponíveis`}>
                           {o.versoes.length} VERSÕES
                         </span>
                      )}
                    </td>
                    <td className="p-3">{v?.data}</td>
                    <td className="p-3">{v?.cliente?.nome}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor(v?.status || '')}`}>{v?.status}</span>
                    </td>
                    <td className="p-3 font-semibold">R$ {(v?.total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 flex gap-1 flex-wrap">
                      <Button size="sm" variant="outline" onClick={() => loadBudget(realIdx)} title="Editar/Ver Versões">
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => duplicarOrcamento(realIdx)} title="Duplicar orçamento" className="text-orange-600 border-orange-300 hover:bg-orange-50">
                        <Copy className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => enviarWhatsApp(o)} title="Enviar por WhatsApp" className="text-green-600 border-green-300 hover:bg-green-50">
                        <MessageCircle className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => enviarEmail(o)} title="Enviar por E-mail" className="text-blue-600 border-blue-300 hover:bg-blue-50">
                        <Mail className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => gerarPdfOrcamento(o, clientes, undefined, simulacaoDados || undefined)} title="Gerar PDF com simulação">
                        <FileDown className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => deleteBudget(realIdx)} title="Excluir tudo">
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Materiais */}
      <section>
        <Button variant="outline" onClick={() => setShowMateriais(!showMateriais)}>
          {showMateriais ? 'Ocultar' : 'Gerenciar'} Materiais
        </Button>
        {showMateriais && (
          <div className="mt-3 bg-card rounded-xl p-5 shadow-card border border-border animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end mb-4">
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label className="text-xs font-semibold">Nome</label>
                <Input value={novoMatNome} onChange={e => setNovoMatNome(e.target.value)} placeholder="MDF Branco 15mm" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Categoria</label>
                <Input value={novoMatCat} onChange={e => setNovoMatCat(e.target.value)} placeholder="Chapas" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Valor (R$)</label>
                <div className="flex gap-2">
                  <Input type="number" step={0.01} min={0.01} value={novoMatValor} onChange={e => setNovoMatValor(e.target.value)} />
                  <Button onClick={saveMaterial}>Salvar</Button>
                </div>
              </div>
            </div>
            <div className="space-y-1">
              {materiais.map((m, i) => (
                <div key={m.id} className="flex justify-between items-center py-2 border-b border-border/50 text-sm gap-2">
                  <span className="flex-1"><strong>{m.nome}</strong> ({m.categoria})</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">R$</span>
                    <Input
                      type="number"
                      step={0.01}
                      min={0.01}
                      value={m.valor}
                      onChange={e => {
                        const novo = parseFloat(e.target.value);
                        if (isNaN(novo)) return;
                        setMateriais(prev => prev.map((mat, idx) => idx === i ? { ...mat, valor: novo } : mat));
                      }}
                      className="w-28 h-8 text-right text-sm font-semibold"
                    />
                    <Button size="sm" variant="destructive" onClick={() => {
                      if (!confirm('Remover?')) return;
                      setMateriais(prev => prev.filter((_, idx) => idx !== i));
                    }}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
