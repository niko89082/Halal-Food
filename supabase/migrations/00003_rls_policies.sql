-- Row Level Security
-- Note: Helper in public schema (auth schema is not writable by migrations)

CREATE OR REPLACE FUNCTION public.org_id() RETURNS UUID AS $$
  SELECT org_id FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Organizations
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "org_select" ON organizations FOR SELECT USING (id = public.org_id());
CREATE POLICY "org_update" ON organizations FOR UPDATE USING (
  id = public.org_id() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin')
  )
);
CREATE POLICY "org_service_role" ON organizations FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Teams
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teams_select" ON teams FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "teams_insert" ON teams FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "teams_update" ON teams FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "teams_delete" ON teams FOR DELETE USING (org_id = public.org_id());
CREATE POLICY "teams_service_role" ON teams FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT USING (id = auth.uid() OR org_id = public.org_id());
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "profiles_service_role" ON profiles FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Agents
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "agents_select" ON agents FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "agents_insert" ON agents FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "agents_update" ON agents FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "agents_delete" ON agents FOR DELETE USING (org_id = public.org_id());
CREATE POLICY "agents_service_role" ON agents FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Runs
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "runs_select" ON runs FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "runs_insert" ON runs FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "runs_update" ON runs FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "runs_service_role" ON runs FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Actions
ALTER TABLE actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "actions_select" ON actions FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "actions_insert" ON actions FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "actions_service_role" ON actions FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Permissions
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "permissions_select" ON permissions FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "permissions_insert" ON permissions FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "permissions_update" ON permissions FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "permissions_delete" ON permissions FOR DELETE USING (org_id = public.org_id());
CREATE POLICY "permissions_service_role" ON permissions FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Approval requests
ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "approvals_select" ON approval_requests FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "approvals_insert" ON approval_requests FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "approvals_update" ON approval_requests FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "approvals_service_role" ON approval_requests FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Credentials
ALTER TABLE credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "credentials_select" ON credentials FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "credentials_insert" ON credentials FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "credentials_update" ON credentials FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "credentials_delete" ON credentials FOR DELETE USING (org_id = public.org_id());
CREATE POLICY "credentials_service_role" ON credentials FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

-- Audit logs (insert only from app, select for own org, no updates/deletes)
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_select" ON audit_logs FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "audit_service_role" ON audit_logs FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');
