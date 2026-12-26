import React, { useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from './src/store';
import { Toast } from './src/components/ui';
import { colors } from './src/theme';
import Shell from './src/components/Shell';
import Landing from './src/screens/Landing';
import Login from './src/screens/Login';
import Dashboard from './src/screens/Dashboard';
import NewInvoice from './src/screens/NewInvoice';
import Bulk from './src/screens/Bulk';
import History from './src/screens/History';
import Kits from './src/screens/Kits';
import Settings from './src/screens/Settings';

function Root() {
  const { data, auth, user, toast } = useApp();
  const [stage, setStage] = useState('landing'); // landing -> login -> app
  const [section, setSection] = useState('dashboard');

  if (!data || auth === undefined) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  let body;
  if (user) {
    const screens = {
      dashboard: <Dashboard go={setSection} />,
      new: <NewInvoice />,
      bulk: <Bulk />,
      history: <History />,
      kits: <Kits />,
      settings: <Settings />,
    };
    body = <Shell section={section} go={setSection}>{screens[section]}</Shell>;
  } else if (stage === 'login') {
    body = <Login onBack={() => setStage('landing')} />;
  } else {
    body = <Landing onSignIn={() => setStage('login')} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="dark" />
      {body}
      <Toast toast={toast} />
    </View>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}
