CREATE TABLE IF NOT EXISTS schools(id text PRIMARY KEY, version integer NOT NULL, data text NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(hash text PRIMARY KEY,school text NOT NULL REFERENCES schools(id), "user" text NOT NULL,role text NOT NULL,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS codes(hash text PRIMARY KEY,school text NOT NULL REFERENCES schools(id), "user" text NOT NULL,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS limits(key text PRIMARY KEY,count integer NOT NULL,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS google_integrations(id text PRIMARY KEY,school text NOT NULL REFERENCES schools(id),staff text NOT NULL,class_id text NOT NULL,file text NOT NULL,sheet text NOT NULL,refresh_secret text NOT NULL,points boolean NOT NULL,dates boolean NOT NULL,active boolean NOT NULL DEFAULT true,UNIQUE(school,class_id));
CREATE TABLE IF NOT EXISTS oauth_states(state text PRIMARY KEY,school text NOT NULL,staff text NOT NULL,class_id text NOT NULL,session_hash text NOT NULL,points boolean NOT NULL,dates boolean NOT NULL,expires bigint NOT NULL);
CREATE TABLE IF NOT EXISTS sync_queue(integration text NOT NULL REFERENCES google_integrations(id),grade_id text NOT NULL,revision integer NOT NULL, row_num integer,next_try timestamptz NOT NULL DEFAULT now(),tries integer NOT NULL DEFAULT 0,status text NOT NULL DEFAULT 'queued',detail text NOT NULL DEFAULT '',PRIMARY KEY(integration,grade_id),UNIQUE(integration,row_num));
CREATE OR REPLACE FUNCTION quest_enqueue_grade() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO sync_queue(integration,grade_id,revision)
 SELECT i.id,g->>'id',(g->>'rev')::integer FROM jsonb_array_elements((NEW.data::jsonb)->'grades') g
 JOIN jsonb_array_elements((NEW.data::jsonb)->'assignments') a ON a->>'id'=g->>'aid'
 JOIN google_integrations i ON i.school=NEW.id AND i.class_id=a->>'classId' AND i.active
 WHERE (g->>'confirmed')::boolean AND (a->>'graded')::boolean
 ON CONFLICT(integration,grade_id) DO UPDATE SET revision=EXCLUDED.revision,status='queued',next_try=now(),tries=0,detail='' WHERE sync_queue.revision < EXCLUDED.revision;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS quest_grade_outbox ON schools;
CREATE TRIGGER quest_grade_outbox AFTER UPDATE OF data ON schools FOR EACH ROW EXECUTE FUNCTION quest_enqueue_grade();
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS school_scope ON schools;
CREATE POLICY school_scope ON schools USING (id=current_setting('quest.school',true)) WITH CHECK(id=current_setting('quest.school',true));
DO $$ DECLARE tab text; BEGIN
 FOREACH tab IN ARRAY ARRAY['sessions','codes','google_integrations','oauth_states'] LOOP
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',tab);
 EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',tab);
 EXECUTE format('DROP POLICY IF EXISTS school_scope ON %I',tab);
 EXECUTE format('CREATE POLICY school_scope ON %I USING (school=current_setting(''quest.school'',true)) WITH CHECK(school=current_setting(''quest.school'',true))',tab);
 END LOOP; END $$;
ALTER TABLE sync_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_queue FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS queue_scope ON sync_queue;
CREATE POLICY queue_scope ON sync_queue USING(EXISTS(SELECT 1 FROM google_integrations WHERE id=integration AND school=current_setting('quest.school',true)));
REVOKE ALL ON schools,sessions,codes,limits,google_integrations,oauth_states,sync_queue FROM PUBLIC;