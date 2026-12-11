// Order matters: fixed paths (checklist, grouped-by-farm, with-evidence)
// must be registered before the `/assessments/:id` patterns.
import './auth';
import './checklist';
import './evidence';
import './assessments';
import './farms';
import './dashboard';
import './reports';
import './activity';
