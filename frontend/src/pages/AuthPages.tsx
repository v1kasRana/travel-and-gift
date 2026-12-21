import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { apiClient } from '../api/client';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function useDemoAccount(type: 'customer' | 'admin') {
    if (type === 'admin') {
      setEmail('admin@travelandgift.example');
      setPassword('LocalAdminPassword2026!');
    } else {
      setEmail('demo.customer@travelandgift.example');
      setPassword('DemoCustomer2026!');
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Login failed');
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Sign in to TravelAndGift</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="input-field" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="input-field" />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="submit" className="btn-primary w-full">Sign In</button>
        </form>
        <div className="mt-5 rounded-lg bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => useDemoAccount('customer')} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand-600 hover:text-brand-700">
              Customer
            </button>
            <button type="button" onClick={() => useDemoAccount('admin')} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-brand-600 hover:text-brand-700">
              Admin
            </button>
          </div>
        </div>
        <div className="mt-4 flex justify-between text-xs text-slate-600">
          <Link to="/register" className="text-brand-700 hover:underline">Create an account</Link>
          <Link to="/forgot-password" className="hover:underline">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await register({ fullName, email, phone: phone || undefined, password, whatsappOptIn });
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Registration failed');
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className="input-field" />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="input-field" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number (e.g. +91...)" className="input-field" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8 chars, upper, lower, number)" className="input-field" />
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={whatsappOptIn} onChange={(e) => setWhatsappOptIn(e.target.checked)} />
            Opt in to WhatsApp order updates
          </label>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="submit" className="btn-primary w-full">Create Account</button>
        </form>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiClient.post('/auth/forgot-password', { email });
    setMsg(res.data.data.message);
  }
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Reset Password</h1>
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your account email" className="input-field" />
          <button type="submit" className="btn-primary w-full">Send Reset Link</button>
        </form>
        {msg && <p className="mt-4 text-sm text-brand-700">{msg}</p>}
      </div>
    </div>
  );
};
