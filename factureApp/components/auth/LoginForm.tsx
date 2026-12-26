"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/auth/fields';
import { getApiErrorMessage } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import axiosInstance from '@/lib/axiosInstance';
import { toast } from "@/hooks/use-toast"
import { clearStoredSession, getDefaultRouteForUser, parseStoredUser } from "@/lib/auth"

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token')
    const user = parseStoredUser(localStorage.getItem('user'))

    if (token && user) {
      if (user.status === 'actif') {
        router.replace(getDefaultRouteForUser(user))
      } else {
        clearStoredSession()
        setError('Votre compte est suspendu ou inactif. Contactez votre administrateur.')
        toast({
          variant: "destructive",
          title: "Acces refuse",
          description: "Votre compte est suspendu ou inactif. Contactez votre administrateur.",
        })
      }
    }
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Email et mot de passe requis');
      toast({
        variant: "destructive",
        title: "Erreur de connexion",
        description: "Veuillez entrer votre email et votre mot de passe.",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await axiosInstance.post('/login', { email, password });

      if (!res.data || res.status !== 200) {
        setError(res.data.message || 'Erreur lors de la connexion');
        setLoading(false);
        return;
      }

      if (res.data.token) {
        try {
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('user', JSON.stringify(res.data.data));
        } catch {}
      }

      toast({
        title: "Connexion réussie",
        description: `Bienvenue ${res.data.data.fullname}!`,
      })

      setTimeout(() => router.push(getDefaultRouteForUser(res.data.data)), 200);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Impossible de se connecter. Vérifiez votre connexion Internet.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormError message={error} />
      <Field id="email" label="E-mail" icon={Mail} type="email" autoComplete="email" placeholder="vous@exemple.com"
        value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Field id="password" label="Mot de passe" icon={Lock} type="password" autoComplete="current-password" placeholder="Votre mot de passe"
        value={password} onChange={(e) => setPassword(e.target.value)} required />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">Mot de passe oublié ?</Link>
      </div>
      <Button type="submit" className="h-11 w-full" disabled={loading}>
        {loading ? "Connexion..." : "Se connecter"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Pas encore de compte ? <Link href="/register" className="font-medium text-primary hover:underline">Créer un compte</Link>
      </p>
    </form>
  );
}
