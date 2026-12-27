import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, Camera, NotebookPen, Plus, Settings } from 'lucide-react';
import type { AiVisionConfig, AppSettings, BackupPayload, Category, Transaction } from './types';
import { getBillingPeriodForDate, getTodayStr } from './utils/date';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  deleteTransactionById,
  deleteTransactionsByIds,
  loadAllData,
  persistCategories,
  persistSettings,
  replaceAllData,
  upsertTransaction,
  upsertTransactionsBatch,
  writeLocalSnapshotSync,
} from './utils/storage';
import { AddExpenseSheet } from './components/AddExpenseSheet';
import { DailyDashboard } from './components/DailyDashboard';
import { MonthlyView } from './components/MonthlyView';
import { PeriodSpreadModal } from './components/PeriodSpreadModal';
import { ScreenshotImportModal } from './components/ScreenshotImportModal';
import { SettingsView } from './components/SettingsView';

type TabKey = 'daily' | 'monthly' | 'settings';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayStr());
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>(
    () => getBillingPeriodForDate(getTodayStr(), 1).key,
  );

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const latestDataRef = useRef({
    transactions,
    categories,
    settings,
  });
  latestDataRef.current = { transactions, categories, settings };

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [screenshotOpen, setScreenshotOpen] = useState(false);
  const [spreadOpen, setSpreadOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    loadAllData()
      .then((data) => {
        setTransactions(data.transactions);
        setCategories(data.categories);
        setSettings(data.settings);
        setSelectedPeriodKey(
          getBillingPeriodForDate(getTodayStr(), data.settings.budget.billingStartDay).key,
        );
      })
      .catch(() => {
        // Fallback already handled inside loadAllData
      })
      .finally(() => setReady(true));
  }, []);

  // Flush full synchronous snapshot whenever app goes to background or closes on iOS
  useEffect(() => {
    if (!ready) return;
    writeLocalSnapshotSync(latestDataRef.current);
  }, [ready, transactions, categories, settings]);

  useEffect(() => {
    if (!ready) return;
    const flushNow = () => {
      writeLocalSnapshotSync(latestDataRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ready]);

  const handleSaveTransaction = async (tx: Transaction) => {
    const exists = transactions.some((item) => item.id === tx.id);
    const nextTxs = exists
      ? transactions.map((item) => (item.id === tx.id ? tx : item))
      : [tx, ...transactions];
    setTransactions(nextTxs);
    writeLocalSnapshotSync({ transactions: nextTxs, categories, settings });
    await upsertTransaction(tx);
    setSelectedDate(tx.date);
    setSelectedPeriodKey(
      getBillingPeriodForDate(tx.date, settings.budget.billingStartDay).key,
    );
    showToast(editingTx ? '已更新这条账目' : tx.type === 'refund' ? '已记一笔退款冲减' : '记好啦 ✨');
  };

  const handleDeleteTransaction = async (id: string) => {
    const nextTxs = transactions.filter((item) => item.id !== id);
    setTransactions(nextTxs);
    writeLocalSnapshotSync({ transactions: nextTxs, categories, settings });
    await deleteTransactionById(id);
    showToast('已删除该条记录');
  };

  const handleImportBatch = async (txs: Transaction[]) => {
    const nextTxs = [...txs, ...transactions];
    setTransactions(nextTxs);
    writeLocalSnapshotSync({ transactions: nextTxs, categories, settings });
    await upsertTransactionsBatch(txs);
    if (txs[0]?.date) {
      setSelectedDate(txs[0].date);
      setSelectedPeriodKey(
        getBillingPeriodForDate(txs[0].date, settings.budget.billingStartDay).key,
      );
      setActiveTab('daily');
    }
    showToast(`已批量入账 ${txs.length} 笔 ✨`);
  };

  const handleApplySpread = async (txs: Transaction[]) => {
    const nextTxs = [...txs, ...transactions];
    setTransactions(nextTxs);
    writeLocalSnapshotSync({ transactions: nextTxs, categories, settings });
    await upsertTransactionsBatch(txs);
    showToast(`已均摊扣减到 ${txs.length} 天 ✨`);
  };

  const handleUndoSpreadGroup = async (ids: string[]) => {
    const idSet = new Set(ids);
    const nextTxs = transactions.filter((item) => !idSet.has(item.id));
    setTransactions(nextTxs);
    writeLocalSnapshotSync({ transactions: nextTxs, categories, settings });
    await deleteTransactionsByIds(ids);
    showToast(`已撤销 ${ids.length} 天均摊记录`);
  };

  const handleSaveSettings = async (next: AppSettings) => {
    setSettings(next);
    writeLocalSnapshotSync({ transactions, categories, settings: next });
    await persistSettings(next);
    setSelectedPeriodKey(
      getBillingPeriodForDate(selectedDate, next.budget.billingStartDay).key,
    );
  };

  const handleUpdateAiConfig = async (aiVision: AiVisionConfig) => {
    const next: AppSettings = { ...settings, aiVision };
    setSettings(next);
    writeLocalSnapshotSync({ transactions, categories, settings: next });
    await persistSettings(next);
  };

  const handleSaveCategories = async (next: Category[]) => {
    setCategories(next);
    writeLocalSnapshotSync({ transactions, categories: next, settings });
    await persistCategories(next);
  };

  const handleRestoreBackup = async (payload: BackupPayload) => {
    await replaceAllData(payload);
    setTransactions(payload.transactions);
    setCategories(payload.categories);
    setSettings(payload.settings);
    setSelectedPeriodKey(
      getBillingPeriodForDate(selectedDate, payload.settings.budget.billingStartDay).key,
    );
  };

  if (!ready) {
    return (
      <div className="cream-journal-bg min-h-dvh flex items-center justify-center text-[#9A8577] text-[14px] font-bold">
        正在打开糯米小账...
      </div>
    );
  }

  return (
    <div className="cream-journal-bg min-h-dvh">
      {/* Global Soft Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] safe-top pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-[#544743] text-[#FFF9F2] text-[12px] font-extrabold shadow-lg animate-pop-in">
            {toast}
          </div>
        </div>
      )}

      {/* Centered Mobile Shell */}
      <main className="max-w-[440px] mx-auto px-4 safe-top min-h-dvh">
        {activeTab === 'daily' && (
          <DailyDashboard
            selectedDate={selectedDate}
            onChangeDate={(d) => {
              setSelectedDate(d);
              setSelectedPeriodKey(
                getBillingPeriodForDate(d, settings.budget.billingStartDay).key,
              );
            }}
            transactions={transactions}
            categories={categories}
            settings={settings}
            onOpenAdd={() => {
              setEditingTx(null);
              setAddSheetOpen(true);
            }}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setAddSheetOpen(true);
            }}
            onOpenScreenshotImport={() => setScreenshotOpen(true)}
          />
        )}

        {activeTab === 'monthly' && (
          <MonthlyView
            periodKey={selectedPeriodKey}
            onChangePeriodKey={setSelectedPeriodKey}
            transactions={transactions}
            categories={categories}
            settings={settings}
            onJumpToDate={(dateStr) => {
              setSelectedDate(dateStr);
              setSelectedPeriodKey(
                getBillingPeriodForDate(dateStr, settings.budget.billingStartDay).key,
              );
              setActiveTab('daily');
            }}
            onOpenPeriodSpread={() => setSpreadOpen(true)}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setAddSheetOpen(true);
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            categories={categories}
            transactions={transactions}
            onSaveSettings={handleSaveSettings}
            onSaveCategories={handleSaveCategories}
            onRestoreBackup={handleRestoreBackup}
            onToast={showToast}
          />
        )}
      </main>

      {/* Sketchbook Bottom Dock */}
      <nav
        aria-label="底部导航"
        className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
      >
        <div className="dock-shell max-w-[440px] mx-auto px-4 pb-3 safe-bottom">
          <div className="sketch-dock pointer-events-auto relative rounded-[26px] px-2 py-1.5 grid grid-cols-5 items-center">
            <button
              type="button"
              onClick={() => setActiveTab('daily')}
              className={`press-bouncy flex flex-col items-center py-1.5 rounded-2xl ${
                activeTab === 'daily'
                  ? 'bg-[#FCE8E6] text-[#C67472]'
                  : 'text-[#968781]'
              }`}
            >
              <NotebookPen className="w-5 h-5" />
              <span className="text-[10px] font-extrabold mt-0.5">今日</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('monthly')}
              className={`press-bouncy flex flex-col items-center py-1.5 rounded-2xl ${
                activeTab === 'monthly'
                  ? 'bg-[#E8F0F8] text-[#6D8BA6]'
                  : 'text-[#968781]'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
              <span className="text-[10px] font-extrabold mt-0.5">月度</span>
            </button>

            {/* Center Cute Crayon Coral-Pink Rounded-Square '+' Button (matching reference!) */}
            <div className="dock-plus-wrap flex justify-center -mt-6">
              <button
                type="button"
                onClick={() => {
                  setEditingTx(null);
                  setAddSheetOpen(true);
                }}
                className="dock-plus-btn sketch-btn-primary press-bouncy w-14 h-14 rounded-[20px] text-white flex items-center justify-center"
                aria-label="记一笔"
              >
                <Plus className="w-7 h-7 stroke-[2.8]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setScreenshotOpen(true)}
              className="press-bouncy flex flex-col items-center py-1.5 rounded-2xl text-[#968781] hover:text-[#C67472]"
            >
              <Camera className="w-5 h-5" />
              <span className="text-[10px] font-extrabold mt-0.5">识图</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`press-bouncy flex flex-col items-center py-1.5 rounded-2xl ${
                activeTab === 'settings'
                  ? 'bg-[#EDF3E4] text-[#7D9464]'
                  : 'text-[#968781]'
              }`}
            >
              <Settings className="w-5 h-5" />
              <span className="text-[10px] font-extrabold mt-0.5">设置</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Manual Fast Entry / Edit Drawer */}
      <AddExpenseSheet
        open={addSheetOpen}
        defaultDate={selectedDate}
        editingTx={editingTx}
        categories={categories}
        transactions={transactions}
        onClose={() => {
          setAddSheetOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
      />

      {/* AI Screenshot Batch Import Modal */}
      <ScreenshotImportModal
        open={screenshotOpen}
        targetDate={selectedDate}
        categories={categories}
        aiConfig={settings.aiVision}
        onUpdateAiConfig={handleUpdateAiConfig}
        onImportBatch={handleImportBatch}
        onClose={() => setScreenshotOpen(false)}
      />

      {/* Historical Period Evenly-Spread Deduction Modal */}
      <PeriodSpreadModal
        open={spreadOpen}
        selectedDate={selectedDate}
        billingStartDay={settings.budget.billingStartDay}
        categories={categories}
        transactions={transactions}
        onClose={() => setSpreadOpen(false)}
        onApplySpread={handleApplySpread}
        onUndoSpreadGroup={handleUndoSpreadGroup}
      />
    </div>
  );
};

export default App;
