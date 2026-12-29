-- Uma vez, como operador no seloo_homologacao. Defina a senha fora do arquivo.
BEGIN;
CREATE ROLE seloo_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 12;
CREATE FUNCTION public.seloo_restrict_signup() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_user = 'seloo_app' AND (NEW.role <> 'user' OR NEW.email_verified OR NEW.email ~* '[.]demo$') THEN
    RAISE EXCEPTION 'Cadastro não permitido';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER seloo_signup_guard BEFORE INSERT ON public."user" FOR EACH ROW EXECUTE FUNCTION public.seloo_restrict_signup();
GRANT CONNECT ON DATABASE seloo_homologacao TO seloo_app;
GRANT USAGE ON SCHEMA public TO seloo_app;
GRANT SELECT, INSERT ON public."user", public.audit_logs, public.campaign_rewards, public.ephemeral_tokens, public.payments, public.wallet_ledger, public.webhook_events TO seloo_app;
GRANT UPDATE(name, email, image, lgpd_accepted_at, updated_at) ON public."user" TO seloo_app;
GRANT SELECT, UPDATE ON public.plans TO seloo_app;
GRANT SELECT, INSERT, UPDATE ON public.campaigns, public.customers, public.invitations, public.loyalty_cards, public.memberships, public.push_notifications_log, public.rewards, public.stamps, public.subscriptions, public.tenants, public.wallet_accounts TO seloo_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.account, public."session", public.verification, public.push_subscriptions TO seloo_app;
GRANT DELETE ON public.campaign_rewards TO seloo_app;
COMMIT;
