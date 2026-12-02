import { Armchair, Calculator, CalendarDays, Clock, Monitor, type LucideIcon } from 'lucide-react';
import { useState, type KeyboardEvent, type ReactElement } from 'react';
import { useSearchParams, type SetURLSearchParams } from 'react-router-dom';
import Alert from '@/components/ui/Alert';
import { cn } from '@/lib/common/utils';
import { PRICE_RULE_TYPE_LABELS } from '@/lib/showtime/priceLabels';
import { useAuthStore } from '@/stores/useAuthStore';
import type { SeatType } from '@/types/cinema/cinema';
import type { PriceRule, PriceRuleType } from '@/types/showtime/pricing';
import PriceRuleFormPanel, { type PriceRulePanelState } from '../components/PriceRuleFormPanel';
import PriceRuleSection from '../components/PriceRuleSection';
import PriceSimulator from '../components/PriceSimulator';
import SeatTypeSurchargeCard from '../components/SeatTypeSurchargeCard';
import SeatTypeSurchargeModal from '../components/SeatTypeSurchargeModal';
import { usePriceRuleRefresh } from '../hooks/usePriceRuleRefresh';

interface PriceManagementTab {
   id: string;
   label: string;
   icon: LucideIcon;
   ruleType?: PriceRuleType;
}

const PRICE_MANAGEMENT_TABS: PriceManagementTab[] = [
   { id: 'simulate', label: 'Tính thử giá vé', icon: Calculator },
   { id: 'seats', label: 'Loại ghế', icon: Armchair },
   { id: 'time-slots', label: PRICE_RULE_TYPE_LABELS.TIME_SLOT, icon: Clock, ruleType: 'TIME_SLOT' },
   { id: 'days', label: 'Ngày chiếu', icon: CalendarDays, ruleType: 'DAY_TYPE' },
   { id: 'screens', label: PRICE_RULE_TYPE_LABELS.SCREEN_TYPE, icon: Monitor, ruleType: 'SCREEN_TYPE' },
];

export function PriceRuleManagementPage(): ReactElement {
   const [searchParams, setSearchParams]: [URLSearchParams, SetURLSearchParams] = useSearchParams();
   const [deletedFilter, setDeletedFilter] = useState<string>('');
   const [panelState, setPanelState] = useState<PriceRulePanelState | null>(null);
   const [editingSeatType, setEditingSeatType] = useState<SeatType | null>(null);
   const [successMessage, setSuccessMessage] = useState<string | null>(null);
   const isAdmin: boolean = useAuthStore((authState) => authState.hasRole('ROLE_ADMIN'));
   const refreshPriceRules: () => void = usePriceRuleRefresh();
   const requestedTabId: string | null = searchParams.get('tab');
   const activeTabId: string = PRICE_MANAGEMENT_TABS.find((tab) => tab.id === requestedTabId)?.id ?? 'simulate';

   function selectTab(tabId: string): void {
      if (tabId === activeTabId) return;
      const nextSearchParams: URLSearchParams = new URLSearchParams(searchParams);
      if (tabId === 'simulate') {
         nextSearchParams.delete('tab');
      } else {
         nextSearchParams.set('tab', tabId);
      }
      setSearchParams(nextSearchParams);
   }

   function handleTabKeyDown(keyboardEvent: KeyboardEvent<HTMLButtonElement>, index: number): void {
      const tabCount: number = PRICE_MANAGEMENT_TABS.length;
      let nextIndex: number;
      switch (keyboardEvent.key) {
         case 'ArrowLeft':
            nextIndex = (index - 1 + tabCount) % tabCount;
            break;
         case 'ArrowRight':
            nextIndex = (index + 1) % tabCount;
            break;
         case 'Home':
            nextIndex = 0;
            break;
         case 'End':
            nextIndex = tabCount - 1;
            break;
         default:
            return;
      }
      keyboardEvent.preventDefault();
      const tabId: string = PRICE_MANAGEMENT_TABS[nextIndex].id;
      document.getElementById(`price-tab-${tabId}`)?.focus();
      selectTab(tabId);
   }

   function handleCreate(ruleType: PriceRuleType): void {
      setSuccessMessage(null);
      setPanelState({ mode: 'create', ruleType });
   }

   function handleEdit(priceRule: PriceRule): void {
      setSuccessMessage(null);
      setPanelState({ mode: 'edit', priceRule });
   }

   function handleEditSeatType(seatType: SeatType): void {
      setSuccessMessage(null);
      setEditingSeatType(seatType);
   }

   function handleCloseSeatType(): void {
      setEditingSeatType(null);
   }

   function handleSaved(message: string): void {
      setPanelState(null);
      setEditingSeatType(null);
      setSuccessMessage(message);
      refreshPriceRules();
   }

   function handlePriceRuleSaved(message: string, priceRule: PriceRule): void {
      const savedTab: PriceManagementTab | undefined = PRICE_MANAGEMENT_TABS.find(
         (tab) => tab.ruleType === priceRule.ruleType,
      );
      if (savedTab) selectTab(savedTab.id);
      handleSaved(message);
   }

   function handleChanged(): void {
      setSuccessMessage(null);
      refreshPriceRules();
   }

   function handleClosePanel(): void {
      setPanelState(null);
   }

   return (
      <div className="w-full min-w-0 max-w-5xl space-y-5">
         <header>
            <h1 className="text-2xl font-bold text-ink-900">Cấu hình giá vé</h1>
            <p className="mt-1 text-sm text-ink-500">
               Giá vé = giá gốc của suất chiếu + phụ thu loại ghế + phụ thu khung giờ + phụ thu theo ngày + phụ thu
               loại phòng.
            </p>
         </header>

         {!isAdmin && (
            <Alert variant="info">
               Bạn có thể xem và tính thử giá vé. Chỉ quản trị viên mới được thay đổi quy tắc giá và phụ thu ghế.
            </Alert>
         )}
         {successMessage && <Alert variant="success">{successMessage}</Alert>}

         <div className="rounded-xl bg-white shadow-card ring-1 ring-ink-200/80">
            <div role="tablist" aria-label="Cấu hình giá vé" className="flex flex-wrap gap-1 px-2 pt-1 sm:gap-x-3">
               {PRICE_MANAGEMENT_TABS.map((tab, index) => (
                  <button
                     key={tab.id}
                     id={`price-tab-${tab.id}`}
                     type="button"
                     role="tab"
                     aria-controls={`price-panel-${tab.id}`}
                     aria-selected={tab.id === activeTabId}
                     tabIndex={tab.id === activeTabId ? 0 : -1}
                     onClick={() => selectTab(tab.id)}
                     onKeyDown={(keyboardEvent) => handleTabKeyDown(keyboardEvent, index)}
                     className={cn(
                        'flex min-h-11 items-center gap-2 whitespace-nowrap rounded-t-md border-b-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 sm:px-4',
                        tab.id === activeTabId
                           ? 'border-brand-600 bg-brand-50 text-brand-700'
                           : 'border-transparent text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                     )}
                  >
                     <tab.icon className="size-4 shrink-0" aria-hidden="true" />
                     {tab.label}
                  </button>
               ))}
            </div>
         </div>

         {PRICE_MANAGEMENT_TABS.map((tab) => (
            <div
               key={tab.id}
               id={`price-panel-${tab.id}`}
               role="tabpanel"
               aria-labelledby={`price-tab-${tab.id}`}
               tabIndex={0}
               hidden={tab.id !== activeTabId}
               className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
               {tab.id === 'simulate' && <PriceSimulator isActive={tab.id === activeTabId} />}
               {tab.id === activeTabId && tab.id === 'seats' && (
                  <SeatTypeSurchargeCard canManage={isAdmin} onEdit={handleEditSeatType} />
               )}
               {tab.id === activeTabId && tab.ruleType && (
                  <PriceRuleSection
                     ruleType={tab.ruleType}
                     deletedFilter={deletedFilter}
                     canManage={isAdmin}
                     onDeletedFilterChange={setDeletedFilter}
                     onCreate={handleCreate}
                     onEdit={handleEdit}
                     onChanged={handleChanged}
                  />
               )}
            </div>
         ))}

         {editingSeatType && (
            <SeatTypeSurchargeModal
               key={editingSeatType.id}
               seatType={editingSeatType}
               onSaved={handleSaved}
               onClose={handleCloseSeatType}
            />
         )}

         {panelState && (
            <PriceRuleFormPanel
               key={panelState.mode === 'edit' ? `edit-${panelState.priceRule.id}` : `create-${panelState.ruleType}`}
               panelState={panelState}
               onSaved={handlePriceRuleSaved}
               onClose={handleClosePanel}
            />
         )}
      </div>
   );
}

export default PriceRuleManagementPage;
