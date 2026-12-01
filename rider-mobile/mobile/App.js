import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import BottomTabs from './src/components/BottomTabs';
import Icon from './src/components/Icon';
import { login, logout, request, restoreSession, setUnauthorizedHandler } from './src/api';
import { colors } from './src/theme';
import CollectionsScreen from './src/screens/CollectionsScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import TasksScreen from './src/screens/TasksScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import { sortTasksNewestFirst } from './src/utils/tasks';


export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [token, setToken] = useState(null);
  const [state, setState] = useState({ session: false });
  const [tab, setTab] = useState('Overview');
  const [starting, setStarting] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [signInError, setSignInError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [taskListOptions, setTaskListOptions] = useState({ filter: 'All', type: null });

  useEffect(() => { setUnauthorizedHandler(() => { setToken(null); setState({ session: false }); setUnreadCount(0); setTab('Overview'); }); return () => setUnauthorizedHandler(null); }, []);

  const openTasks = (filter = 'All', type = null) => {
    setTaskListOptions({ filter, type });
    setTab('Tasks');
  };

  const reload = useCallback(async () => {
    const nextState = await request('/api/state');
    setState(nextState);
    setSyncError('');
    return nextState;
  }, []);

  useEffect(() => {
    let mounted = true;
    const restoreSavedSession = async () => {
      try {
        const restored = await restoreSession();
        if (restored) {
          if (!mounted) return;
          setToken(restored.tokens.accessToken);
          setState(restored.state);
        }
      } catch (error) {
        if (mounted) setSignInError(error.message || 'Could not connect to the rider service. Try again.');
      } finally {
        if (mounted) setStarting(false);
      }
    };
    restoreSavedSession();
    return () => { mounted = false; };
  }, []);

  const signIn = async (email, password) => {
    const result = await login(email, password);
    setToken(result.accessToken);
    const riderState = await request('/api/state');
    setState(riderState);
    setSignInError('');
    setSyncError('');
    setTab('Overview');
  };

  const refresh = async () => {
    setRefreshing(true);
    try {
      await reload();
    } catch (error) {
      setSyncError(error.message || 'Updates could not sync.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!token || !state.session) return undefined;
    const stateListener = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        reload(token).catch((error) => setSyncError(error.message || 'Updates could not sync.'));
      }
    });
    return () => stateListener.remove();
  }, [token, state.session, reload]);

  const signOut = async () => {
    try { await logout(); } catch { /* Local credentials are cleared even if the server is offline. */ }
    setToken(null);
    setState({ session: false });
    setSyncError('');
    setSignInError('');
    setUnreadCount(0);
    setTab('Overview');
  };

  const tasks = useMemo(() => sortTasksNewestFirst(state.tasks || []), [state.tasks]);

  if (starting) {
    return (
      <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.loadingScreen}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingMark}><Icon name="leaf-outline" size={27} color={colors.brand} /></View>
        <ActivityIndicator size="small" color={colors.brand} />
        <Text style={styles.loadingText}>Securely checking your rider session…</Text>
      </SafeAreaView>
    );
  }

  if (!token || !state.session) {
    return (
      <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <LoginScreen onSignIn={signIn} initialError={signInError} />
      </SafeAreaView>
    );
  }

  const collections = state.cols || [];
  const conditionEnabled = state.features?.boxConditionReports === true;

  return (
    <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      {syncError ? (
        <View accessibilityRole="alert" style={styles.syncBanner}>
          <Icon name="cloud-offline-outline" size={17} color={colors.warning} />
          <Text style={styles.syncText} numberOfLines={2}>{syncError}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Retry sync" onPress={refresh} style={styles.retryButton}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      <View style={styles.screen}>
        {tab === 'Overview' ? <DashboardScreen state={state} tasks={tasks} collections={collections} refreshing={refreshing} onRefresh={refresh} onOpenTasks={() => openTasks()} onOpenTaskFilter={openTasks} onOpenCollections={() => setTab('Collections')} token={token} reload={reload} conditionEnabled={conditionEnabled} onOpenNotifications={() => setTab('Notifications')} unreadCount={unreadCount} /> : null}
        {tab === 'Tasks' ? <TasksScreen tasks={tasks} initialFilter={taskListOptions.filter} taskTypeFilter={taskListOptions.type} token={token} reload={reload} conditionEnabled={conditionEnabled} refreshing={refreshing} onRefresh={refresh} onOpenNotifications={() => setTab('Notifications')} unreadCount={unreadCount} selectedTaskId={selectedTaskId} /> : null}
        {tab === 'Collections' ? <CollectionsScreen collections={collections} logs={state.logs || []} summary={state.summary} refreshing={refreshing} onRefresh={refresh} onOpenNotifications={() => setTab('Notifications')} unreadCount={unreadCount} /> : null}
        {tab === 'Profile' ? <ProfileScreen profile={state.profile} onSignOut={signOut} refreshing={refreshing} onRefresh={refresh} onOpenNotifications={() => setTab('Notifications')} unreadCount={unreadCount} /> : null}
        {tab === 'Notifications' ? <NotificationsScreen token={token} onOpenTask={(taskId) => { setSelectedTaskId(taskId); openTasks('All'); }} onUnreadCountChange={setUnreadCount} /> : null}
      </View>
      <BottomTabs selected={tab} onSelect={setTab} openTaskCount={tasks.filter((task) => ['Assigned', 'In Progress', 'Skipped'].includes(task.status)).length} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  screen: { flex: 1 },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 13, backgroundColor: colors.background, padding: 24 },
  loadingMark: { width: 58, height: 58, borderRadius: 20, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  loadingText: { color: colors.muted, fontSize: 13, textAlign: 'center' },
  syncBanner: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.warningSoft, borderBottomWidth: 1, borderColor: '#F0DFC2' },
  syncText: { color: colors.warning, fontSize: 12, lineHeight: 17, flex: 1 },
  retryButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 8 },
  retryText: { color: colors.brandDeep, fontWeight: '800', fontSize: 12 },
});
