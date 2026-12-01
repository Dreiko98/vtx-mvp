-- Keep legacy seed/enrichment tools compatible on newly created databases.
CREATE TRIGGER deliverable_description_fallback AFTER INSERT ON deliverables
 WHEN NEW.description=''
 BEGIN
  UPDATE deliverables SET description=NEW.title WHERE id=NEW.id;
 END;
