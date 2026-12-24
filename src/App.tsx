import { Component, type ReactNode } from 'react';
import { Redirect, Route, Router, Switch } from 'wouter';
import { useHashLocation } from 'wouter/use-hash-location';
import { Coran, Fatwa, Invocations, Takwin } from './screens/Areas';
import { Home } from './screens/Home';
import { Month } from './screens/Month';
import { Mosques } from './screens/Mosques';
import { Qibla } from './screens/Qibla';
import { Settings } from './screens/Settings';
import { Travel } from './screens/Travel';

/** Last resort: a bug must never leave a blank page. */
class ErrorScreen extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override render() {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <main className="screen day body">
        <h1>L’application a rencontré un problème</h1>
        <p role="alert">Vos réglages sont conservés.</p>
        <button
          type="button"
          className="primary"
          onClick={() => {
            location.reload();
          }}
        >
          Recharger
        </button>
      </main>
    );
  }
}

/** Addresses live after the `#`, so that any static host serves the application. */
export function App() {
  return (
    <ErrorScreen>
      <Router hook={useHashLocation}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/qibla" component={Qibla} />
          <Route path="/mosquees" component={Mosques} />
          <Route path="/voyage" component={Travel} />
          <Route path="/mois" component={Month} />
          <Route path="/reglages" component={Settings} />
          <Route path="/coran" component={Coran} />
          <Route path="/fatwa" component={Fatwa} />
          <Route path="/invocations" component={Invocations} />
          <Route path="/takwin" component={Takwin} />
          <Route>
            <Redirect to="/" replace />
          </Route>
        </Switch>
      </Router>
    </ErrorScreen>
  );
}
