import { TabId, Cliente, Orcamento, Venda } from '@/types/comstilo';
import { LayoutDashboard, FileText, Users, Ruler, ShoppingCart } from 'lucide-react';
import logoComstilo from '@/assets/logo-comstilo.png';
import { BuscaGlobal } from './BuscaGlobal';

interface HeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  clientes: Cliente[];
  orcamentos: Orcamento[];
  vendasPorMes: Record<string, Venda[]>;
}

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'orcamentos', label: 'Orçamentos', icon: <FileText className="w-4 h-4" /> },
  { id: 'clientes', label: 'Clientes', icon: <Users className="w-4 h-4" /> },
  { id: 'chapas', label: 'Chapas', icon: <Ruler className="w-4 h-4" /> },
  { id: 'vendas', label: 'Vendas', icon: <ShoppingCart className="w-4 h-4" /> },
];

export function Header({ activeTab, onTabChange, clientes, orcamentos, vendasPorMes }: HeaderProps) {
  return (
    <header className="gradient-header rounded-t-2xl">
      <div className="px-6 py-5 flex items-center gap-6 flex-wrap">
        <img src={logoComstilo} alt="Comstilo Logo" className="w-16 h-16 rounded-full object-cover shadow-elevated" />
        <div className="flex-1 border-l border-primary-foreground/30 pl-5 text-primary-foreground">
          <strong className="text-warning block text-sm">Comstilo Móveis Sob Medida</strong>
          <p className="text-xs opacity-90">Qualidade, sofisticação e projetos exclusivos.</p>
          <p className="text-xs opacity-80 mt-0.5">
            FÁBRICA DE MÓVEIS SOARES LTDA · CNPJ: 14.282.572/0001-15
          </p>
          <p className="text-xs opacity-80">
            Rua Araranguá, 314 - Ubatuba - São Francisco do Sul/SC · (47) 9 9676-7285
          </p>
        </div>
        <BuscaGlobal clientes={clientes} orcamentos={orcamentos} vendasPorMes={vendasPorMes} onNavigate={onTabChange} />
      </div>
      <nav className="px-6 pb-3 flex gap-2 flex-wrap">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
              activeTab === tab.id
                ? 'bg-card text-primary shadow-card'
                : 'text-primary-foreground/80 hover:bg-primary-foreground/10'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
