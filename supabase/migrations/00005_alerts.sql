-- Alert system tables

CREATE TABLE alert_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('agent_down', 'error_rate', 'cost_spike')),
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  slack_webhook_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_alert_rules_org ON alert_rules(org_id);

CREATE TABLE alert_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  message TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  acknowledged BOOLEAN NOT NULL DEFAULT false,
  acknowledged_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_alert_events_org ON alert_events(org_id);
CREATE INDEX idx_alert_events_created ON alert_events(created_at DESC);

-- RLS
ALTER TABLE alert_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alert_rules_select" ON alert_rules FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "alert_rules_insert" ON alert_rules FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "alert_rules_update" ON alert_rules FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "alert_rules_delete" ON alert_rules FOR DELETE USING (org_id = public.org_id());
CREATE POLICY "alert_rules_service_role" ON alert_rules FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');

ALTER TABLE alert_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alert_events_select" ON alert_events FOR SELECT USING (org_id = public.org_id());
CREATE POLICY "alert_events_insert" ON alert_events FOR INSERT WITH CHECK (org_id = public.org_id());
CREATE POLICY "alert_events_update" ON alert_events FOR UPDATE USING (org_id = public.org_id());
CREATE POLICY "alert_events_service_role" ON alert_events FOR ALL USING ((auth.jwt() ->> 'role') = 'service_role');
