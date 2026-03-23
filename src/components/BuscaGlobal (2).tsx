import { useState, useRef, useEffect } from 'react';
import { Search, X, FileText, Users, ShoppingCart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Cliente, Orcamento, Venda, TabId } from '@/types/comstilo';

interface BuscaGlobalProps {
  clientes: Cliente[];
  orcamentos: Orcamento[];
  vendasPorMes: Record<string, Venda[]>;
  onNavigate: (tab: TabId) => void;
}

interface Resultado {
  tipo: 'cliente' | 'orcamento' | 'venda';
  titulo: string;
  subtitulo: string;
  tab: TabId;
}

export function BuscaGlobal({ clientes, orcamentos, vendasPorMes, onNavigate }: BuscaGlobalProps) {
  const [termo, setTermo] = useState('');
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const resultados: Resultado[] = [];
  const t = termo.toLowerCase().trim();

  if (t.length >= 2) {
    // Clientes
    clientes.filter(c => c.nome.toLowerCase().includes(t) || c.documento?.includes(t) || c.telefone?.includes(t))
      .slice(0, 5)
      .forEach(c => resultados.push({
        tipo: 'cliente', titulo: c.nome, subtitulo: `${c.tipo} · ${c.telefone || c.email || ''}`, tab: 'clientes'
      }));

    // Orçamentos
    orcamentos.filter(o => {
      const v = o.versoes[o.versoes.length - 1];
      return o.numero.includes(t) || v?.cliente?.nome?.toLowerCase().includes(t) || v?.descricao?.toLowerCase().includes(t);
    }).slice(0, 5).forEach(o => {
      const v = o.versoes[o.versoes.length - 1];
      resultados.push({
        tipo: 'orcamento', titulo: `Orçamento #${o.numero}`, subtitulo: `${v?.cliente?.nome || ''} · ${v?.status || ''}`, tab: 'orcamentos'
      });
    });

    // Vendas
    Object.entries(vendasPorMes).forEach(([chave, vendas]) => {
      vendas.filter(v => {
        const cli = clientes.find(c => c.id === v.clienteId);
        return cli?.nome.toLowerCase().includes(t) || v.obs?.toLowerCase().includes(t);
      }).slice(0, 3).forEach(v => {
        const cli = clientes.find(c => c.id === v.clienteId);
        resultados.push({
          tipo: 'venda', titulo: cli?.nome || 'Venda', subtitulo: `${chave} · R$ ${v.valorProduto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, tab: 'vendas'
        });
      });
    });
  }

  const icons = { cliente: <Users className="w-4 h-4" />, orcamento: <FileText className="w-4 h-4" />, venda: <ShoppingCart className="w-4 h-4" /> };
  const colors = { cliente: 'text-accent', orcamento: 'text-warning', venda: 'text-success' };

  return (
    <div ref={ref} className="relative w-full max-w-xs">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-foreground/50" />
        <Input
          placeholder="Buscar..."
          value={termo}
          onChange={e => { setTermo(e.target.value); setAberto(true); }}
          onFocus={() => setAberto(true)}
          className="pl-8 pr-8 h-8 bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/40 text-sm"
        />
        {termo && (
          <button onClick={() => { setTermo(''); setAberto(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-primary-foreground/50 hover:text-primary-foreground">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {aberto && t.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-card rounded-lg shadow-elevated border border-border z-50 max-h-80 overflow-y-auto">
          {resultados.length === 0 ? (
            <p className="text-sm text-muted-foreground p-3 text-center">Nenhum resultado encontrado</p>
          ) : (
            resultados.map((r, i) => (
              <button
                key={i}
                onClick={() => { onNavigate(r.tab); setAberto(false); setTermo(''); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left border-b border-border last:border-0"
              >
                <span className={colors[r.tipo]}>{icons[r.tipo]}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground truncate">{r.titulo}</div>
                  <div className="text-xs text-muted-foreground truncate">{r.subtitulo}</div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
