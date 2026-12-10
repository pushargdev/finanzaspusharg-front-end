import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Sidebar, { MobileBars, NAV } from './components/Sidebar';
import HomeView from './components/HomeView';
import ProjectsView from './components/ProjectsView';
import TasksView from './components/TasksView';
import PaymentsView from './components/PaymentsView';
import ClientsView from './components/ClientsView';
import VaultView from './components/VaultView';
import TransactionModal from './components/TransactionModal';
import ProjectModal from './components/ProjectModal';
import PaymentModal from './components/PaymentModal';
import LoginScreen from './components/LoginScreen';
import UserSettings from './components/UserSettings';
import UpdateManager from './components/UpdateManager';
import { Dialog, Field } from './components/ui';
import { useTheme } from './lib/theme';

import {
  fetchProjects,
  fetchTransactions,
  createProject,
  updateProject,
  deleteProject,
  createTransaction,
  updateTransactionStatus,
  deleteTransaction,
  fetchDolar,
  registerPayment,
  wakeBackend,
  fetchMe,
  tasksApi,
  clientsApi,
  vaultApi,
  fetchTeam,
} from './services/api';
import { useSyncedList } from './lib/useSyncedList';
import { projectColor } from './lib/format';

const TABS = new Set([...NAV.map((n) => n.id), 'settings']);
const VAULT_IDLE_MS = 5 * 60 * 1000;
const tabFromHash = () => {
  const h = window.location.hash.slice(1);
  return TABS.has(h) ? h : 'home';
};

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('pusharg_user');
    return saved ? JSON.parse(saved) : null;
  });
  const theme = useTheme();

  // The open screen lives in the URL hash so back/forward and reloads keep it.
  const [tab, setTabState] = useState(tabFromHash);
  useEffect(() => {
    const onHash = () => setTabState(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const setTab = useCallback((id) => {
    if (window.location.hash !== `#${id}`) window.location.hash = id;
    setTabState(id);
    window.scrollTo(0, 0);
  }, []);

  // State arrays for live/mock data
  const [projectsRaw, setProjects] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loginNotice, setLoginNotice] = useState('');
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const tasks = useSyncedList('pusharg_tasks', tasksApi);
  const clients = useSyncedList('pusharg_clients', clientsApi);
  const vault = useSyncedList('pusharg_vault_items', vaultApi);
  const [serverTeam, setServerTeam] = useState([]);

  // Vault key lives only in memory and locks itself after 5 minutes without activity.
  const [vaultKey, setVaultKeyState] = useState(null);
  const [lockAt, setLockAt] = useState(0);
  const touchVault = useCallback(() => setLockAt(Date.now() + VAULT_IDLE_MS), []);
  const setVaultKey = useCallback((key) => {
    setVaultKeyState(key);
    setLockAt(Date.now() + VAULT_IDLE_MS);
  }, []);
  useEffect(() => {
    if (!vaultKey) return undefined;
    const id = setInterval(() => Date.now() > lockAt && setVaultKeyState(null), 5000);
    return () => clearInterval(id);
  }, [vaultKey, lockAt]);

  // Live "dólar blue" rate (real-time from backend). Fallback while loading.
  const [dolar, setDolar] = useState({ promedio: 1280, venta: 1280, compra: 1280, fecha: null });
  const dolarRate = dolar?.promedio || 1280;

  // Modals state
  const [isNewTxOpen, setIsNewTxOpen] = useState(false);
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [payingProject, setPayingProject] = useState(null);
  const [pickPayOpen, setPickPayOpen] = useState(false);

  const projects = useMemo(() => projectsRaw.map((p) => ({ ...p, color: projectColor(p) })), [projectsRaw]);
  const me = currentUser?.alias || currentUser?.name || 'Equipo';
  const team = useMemo(() => {
    const names = [
      me,
      ...serverTeam.map((u) => u.alias || u.name),
      ...projects.flatMap((p) => (p.contributions || []).map((c) => c.member)),
      ...tasks.items.map((t) => t.assignee),
    ];
    return [...new Set(names.filter(Boolean).map((n) => n.trim()))];
  }, [me, serverTeam, projects, tasks.items]);

  // Wake the (sleeping) Render backend as soon as the app loads.
  useEffect(() => {
    wakeBackend();
  }, []);

  // Fetch real-time data from Render API on mount if logged in
  useEffect(() => {
    if (currentUser) {
      fetchMe().catch(() => {}); // a 401 here logs out through the event above
      loadLiveBackendData();
      fetchTeam()
        .then((list) => Array.isArray(list) && setServerTeam(list))
        .catch(() => {});
    }
  }, [currentUser]);

  // Fetch the live dólar blue rate on mount and refresh every 5 minutes.
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchDolar();
        if (active && data && data.promedio) setDolar(data);
      } catch (err) {
        console.error('Error al obtener cotización del dólar:', err);
      }
    };
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const loadLiveBackendData = async () => {
    try {
      const [projData, txData] = await Promise.all([fetchProjects(), fetchTransactions()]);

      if (Array.isArray(projData)) {
        setProjects(projData.map((p) => ({ ...p, id: p._id || p.id })));
      }
      if (Array.isArray(txData)) {
        setTransactions(txData.map((t) => ({ ...t, id: t._id || t.id })));
      }
      setIsLiveConnected(true);
    } catch (err) {
      console.warn('Render API connection notice:', err.message);
      setIsLiveConnected(false);
    }
  };

  const syncAll = () => {
    loadLiveBackendData();
    tasks.reload();
    clients.reload();
    vault.reload();
  };

  const handleLoginSuccess = (userData) => {
    setLoginNotice('');
    setCurrentUser(userData);
    localStorage.setItem('pusharg_user', JSON.stringify(userData));
  };

  const handleLogout = useCallback((notice = '') => {
    setVaultKeyState(null);
    setCurrentUser(null);
    setProjects([]);
    setTransactions([]);
    setLoginNotice(notice);
    localStorage.removeItem('pusharg_user');
  }, []);

  // Any 401 from the API (expired or revoked token) sends the user back to the login.
  useEffect(() => {
    const onUnauthorized = () => handleLogout('Tu sesión venció. Volvé a iniciar sesión.');
    window.addEventListener('pusharg:unauthorized', onUnauthorized);
    return () => window.removeEventListener('pusharg:unauthorized', onUnauthorized);
  }, [handleLogout]);

  // Handlers for Project Operations
  const handleAddProject = async (newProj) => {
    // Optimistic add, but roll back and warn if the save actually fails
    // (e.g. Render free tier waking up), so we never leave a phantom card
    // with a temporary id that can't be paid or edited.
    setProjects((prev) => [newProj, ...prev]);
    try {
      await createProject(newProj);
      await loadLiveBackendData();
    } catch (err) {
      console.error('Error saving project to backend:', err);
      setProjects((prev) => prev.filter((p) => p.id !== newProj.id));
      alert('No se pudo guardar el proyecto. El servidor puede estar iniciando (se duerme tras un rato sin uso). Esperá unos segundos y volvé a intentar.');
    }
  };

  const handleUpdateProject = async (projId, updatedData) => {
    setProjects((prev) => prev.map((p) => (p.id === projId || p._id === projId ? { ...p, ...updatedData } : p)));

    if (projId && !String(projId).startsWith('proj-')) {
      try {
        await updateProject(projId, updatedData);
        await loadLiveBackendData();
      } catch (err) {
        console.error('Error updating project on backend:', err);
      }
    }
  };

  const handleDeleteProject = async (projId) => {
    setProjects((prev) => prev.filter((p) => p.id !== projId));
    setSelectedProjectId(null);
    try {
      await deleteProject(projId);
      loadLiveBackendData();
    } catch (err) {
      console.error('Error deleting project from backend:', err);
    }
  };

  const handleRegisterPayment = async (paymentData) => {
    if (!payingProject) return;
    const projId = payingProject._id || payingProject.id;

    // Optimistic local update
    const amtARS = paymentData.amountARS || 0;
    const amtUSD = paymentData.amountUSD || 0;

    setProjects((prevProjs) =>
      prevProjs.map((p) => ((p._id || p.id) === projId ? { ...p, paidARS: (p.paidARS || 0) + amtARS, paidUSD: (p.paidUSD || 0) + amtUSD } : p))
    );

    // Add Income Transaction to local list
    const newPaymentTx = {
      id: `tx-${Date.now()}`,
      type: 'Ingreso',
      title: paymentData.note || `Pago - ${payingProject.name}`,
      projectId: projId,
      projectName: payingProject.name,
      client: payingProject.client,
      category: 'Cobro Proyecto',
      amountARS: amtARS,
      amountUSD: amtUSD,
      status: 'Cobrado',
      date: paymentData.date || new Date().toISOString().slice(0, 10),
    };
    setTransactions((prevTxs) => [newPaymentTx, ...prevTxs]);

    // Send to live backend if synced project
    if (projId && !String(projId).startsWith('proj-')) {
      try {
        await registerPayment(projId, paymentData);
        await loadLiveBackendData();
      } catch (err) {
        console.warn('Backend payment sync notice:', err.message);
      }
    }
  };

  // Handlers for Transaction Operations
  const handleAddTransaction = async (newTx) => {
    setTransactions((prev) => [newTx, ...prev]);
    try {
      await createTransaction(newTx);
      loadLiveBackendData();
    } catch (err) {
      console.error('Error saving transaction to backend:', err);
    }
  };

  const handleMarkPaid = async (txId) => {
    const tx = transactions.find((t) => t.id === txId);
    const targetStatus = tx?.type === 'Ingreso' ? 'Cobrado' : 'Pagado';
    setTransactions((prev) => prev.map((t) => (t.id === txId ? { ...t, status: targetStatus } : t)));
    try {
      await updateTransactionStatus(txId, targetStatus);
      loadLiveBackendData();
    } catch (err) {
      console.error('Error updating transaction status:', err);
    }
  };

  const handleDeleteTransaction = async (txId) => {
    setTransactions((prev) => prev.filter((t) => t.id !== txId));
    try {
      await deleteTransaction(txId);
      loadLiveBackendData();
    } catch (err) {
      console.error('Error deleting transaction from backend:', err);
    }
  };

  const openProject = (id) => {
    setSelectedProjectId(id);
    setTab('projects');
  };
  const pay = (project) => (project ? setPayingProject(project) : setPickPayOpen(true));

  // If not logged in, render LoginScreen
  if (!currentUser) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} notice={loginNotice} />
        <UpdateManager />
      </>
    );
  }

  const openTasks = tasks.items.filter((t) => t.status !== 'done' && t.assignee === me).length;

  return (
    <div className="min-h-screen bg-bg text-ink md:flex">
      <UpdateManager />
      <Sidebar
        tab={tab}
        setTab={setTab}
        counts={{ tasks: openTasks, projects: projects.filter((p) => p.status !== 'Completado').length }}
        projects={projects}
        onOpenProject={openProject}
        currentUser={currentUser}
        onLogout={() => handleLogout()}
        dolar={dolar}
        live={isLiveConnected}
        onSync={syncAll}
        theme={theme}
      />
      <MobileBars tab={tab} setTab={setTab} currentUser={currentUser} live={isLiveConnected} onSync={syncAll} theme={theme} />

      <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-5 md:pb-12 lg:px-8 lg:pt-7">
        {tab === 'home' && (
          <HomeView
            projects={projects}
            transactions={transactions}
            tasks={tasks.items}
            me={me}
            onToggleTask={(t) => tasks.update(t.id, { status: 'done' })}
            setTab={setTab}
            onOpenProject={openProject}
            onNewPayment={() => pay(null)}
          />
        )}
        {tab === 'projects' && (
          <ProjectsView
            projects={projects}
            transactions={transactions}
            tasks={tasks.items}
            vaultCount={(pid) => vault.items.filter((v) => v.projectId === pid).length}
            selectedId={selectedProjectId}
            onSelect={setSelectedProjectId}
            onNew={() => setIsNewProjectOpen(true)}
            onEdit={setEditingProject}
            onDelete={handleDeleteProject}
            onPay={pay}
            setTab={setTab}
          />
        )}
        {tab === 'tasks' && (
          <TasksView tasks={tasks.items} projects={projects} team={team} onAdd={tasks.add} onUpdate={tasks.update} onRemove={tasks.remove} />
        )}
        {tab === 'payments' && (
          <PaymentsView
            projects={projects}
            transactions={transactions}
            team={team}
            rate={dolarRate}
            onPay={pay}
            onNewExpense={() => setIsNewTxOpen(true)}
            onAddTransaction={handleAddTransaction}
            onMarkPaid={handleMarkPaid}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}
        {tab === 'clients' && (
          <ClientsView
            clients={clients.items}
            projects={projects}
            onAdd={clients.add}
            onUpdate={clients.update}
            onRemove={clients.remove}
            onOpenProject={openProject}
          />
        )}
        {tab === 'vault' && (
          <VaultView store={vault} projects={projects} me={me} vaultKey={vaultKey} setVaultKey={setVaultKey} lockAt={lockAt} touch={touchVault} />
        )}
        {tab === 'settings' && (
          <UserSettings
            currentUser={currentUser}
            setCurrentUser={(updated) => {
              setCurrentUser(updated);
              localStorage.setItem('pusharg_user', JSON.stringify(updated));
            }}
            theme={theme}
          />
        )}
      </main>

      {/* Mounted only while open so its fields start fresh each time. */}
      {isNewTxOpen && (
        <TransactionModal isOpen onClose={() => setIsNewTxOpen(false)} projects={projects} onAddTransaction={handleAddTransaction} rate={dolarRate} />
      )}

      <ProjectModal
        isOpen={isNewProjectOpen || !!editingProject}
        projectToEdit={editingProject}
        onClose={() => {
          setIsNewProjectOpen(false);
          setEditingProject(null);
        }}
        onAddProject={handleAddProject}
        onUpdateProject={handleUpdateProject}
        rate={dolarRate}
      />

      <PaymentModal
        isOpen={!!payingProject}
        project={payingProject}
        onClose={() => setPayingProject(null)}
        onSubmit={handleRegisterPayment}
        fallbackRate={dolarRate}
      />

      <Dialog open={pickPayOpen} onClose={() => setPickPayOpen(false)} title="Registrar cobro">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const p = projects.find((x) => x.id === e.currentTarget.project.value);
            setPickPayOpen(false);
            if (p) setPayingProject(p);
          }}
        >
          <Field label="¿De qué proyecto es el cobro?">
            <select name="project" className="field" required>
              {projects
                .filter((p) => p.status !== 'Completado')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.client}
                  </option>
                ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={() => setPickPayOpen(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-p">
              Continuar
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
