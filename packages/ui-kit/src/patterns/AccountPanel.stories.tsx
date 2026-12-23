import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { AccountPanel, type AccountPanelActions, type AccountPanelState } from './AccountPanel';

const meta = {
  title: '07 Composite Patterns/Account Preferences',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const learnerEmail = 'learner@example.test';
const fixturePassword = 'example-password';

function Example({ initial }: { initial: AccountPanelState }) {
  const [state, setState] = useState(initial);
  const actions: AccountPanelActions = {
    async signIn(email, password) {
      if (email !== learnerEmail || password !== fixturePassword) throw new Error('invalid_credentials');
      setState({ phase: 'signed-in', email, sync: 'synced', importAvailable: true });
    },
    async signOut() { setState({ phase: 'guest' }); },
    async changePassword(current, next) {
      if (current !== fixturePassword) throw new Error('invalid_credentials');
      if (next === current) throw new Error('same_password');
    },
    async chooseImport(importGuest) {
      setState({ ...state, importAvailable: false, sync: importGuest ? 'syncing' : 'synced', pending: importGuest });
    },
    retry() { setState({ ...state, sync: 'syncing' }); },
  };
  return <div style={{ maxInlineSize: 360 }}><AccountPanel state={state} actions={actions} /></div>;
}

export const GuestSignIn: Story = {
  globals: { language: 'en' },
  render: () => <Example initial={{ phase: 'guest' }} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    const email = canvas.getByLabelText('Email');
    const password = canvas.getByLabelText('Password');
    await expect(email).toHaveFocus();
    await userEvent.type(email, learnerEmail);
    await userEvent.type(password, 'wrong-password');
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Check your email and password');
    await expect(password).toHaveValue('');
    await userEvent.type(password, fixturePassword);
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(await canvas.findByText(learnerEmail)).toBeVisible();
    await expect(canvas.queryByLabelText('Password')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Continue without copying' }));
    await expect(canvas.getByText('Progress synced.')).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Copy guest progress' })).not.toBeInTheDocument();
  },
};

export const GuestImport: Story = {
  globals: { language: 'ru', theme: 'light' },
  render: () => <Example initial={{ phase: 'signed-in', email: learnerEmail, sync: 'synced', importAvailable: true }} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Скопировать гостевой прогресс' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Изменения на этом устройстве ожидают синхронизации.');
    await expect(canvas.queryByRole('button', { name: 'Скопировать гостевой прогресс' })).not.toBeInTheDocument();
  },
};

export const PasswordChange: Story = {
  globals: { language: 'en' },
  render: () => <Example initial={{ phase: 'signed-in', email: learnerEmail, sync: 'synced' }} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Change password' }));
    const current = canvas.getByLabelText('Current password');
    await expect(current).toHaveFocus();
    await userEvent.type(current, fixturePassword);
    await userEvent.type(canvas.getByLabelText('New password'), 'example-new-password');
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByText('Password changed.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Change password' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(canvas.queryByText(learnerEmail)).not.toBeInTheDocument());
  },
};

export const SyncFailure: Story = {
  globals: { language: 'es' },
  render: () => <Example initial={{ phase: 'signed-in', email: learnerEmail, sync: 'error', pending: true }} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('No se pudo sincronizar el progreso.');
    await userEvent.click(canvas.getByRole('button', { name: 'Reintentar sincronización' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Sincronizando el progreso…');
  },
};

export const ExpiredSession: Story = {
  globals: { language: 'es', theme: 'light' },
  render: () => <Example initial={{ phase: 'expired' }} />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Tu sesión ha caducado.');
    await userEvent.click(canvas.getByRole('button', { name: 'Iniciar sesión' }));
    await expect(canvas.getByLabelText('Correo electrónico')).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Cancelar' }));
    await expect(canvas.getByRole('button', { name: 'Iniciar sesión' })).toHaveFocus();
  },
};
