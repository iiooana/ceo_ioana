# Graph Report - code  (2026-12-27)

## Corpus Check
- 118 files · ~42,238 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 629 nodes · 916 edges · 56 communities (50 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3278121c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- composer.json
- Architecture Best Practices
- Security Best Practices
- scripts
- Database Performance Best Practices
- Project CLAUDE.md (Laravel Boost Guidelines)
- /graphify Skill
- User.php
- dependencies
- Events & Notifications Best Practices
- Error Handling Best Practices
- Task Scheduling Best Practices
- Goals/Index.jsx
- Graphs/Index.jsx
- HTTP Client Best Practices
- Routing & Controllers Best Practices
- Validation & Forms Best Practices
- AppServiceProvider
- TestCase
- ExampleTest
- laravel-boost
- Illuminate\Http\Request
- bootstrap/app.php
- public/robots.txt (Allow All Crawlers)
- Illuminate\Database\Eloquent\Model
- Diaries/Index.jsx
- DiaryStat.jsx
- Diary

## God Nodes (most connected - your core abstractions)
1. `Activity` - 21 edges
2. `Diary` - 19 edges
3. `Goal` - 15 edges
4. `/graphify Skill` - 15 edges
5. `QuestionComponent` - 13 edges
6. `Habit` - 12 edges
7. `Question` - 12 edges
8. `useUnsavedChangesWarning()` - 12 edges
9. `Project CLAUDE.md (Laravel Boost Guidelines)` - 12 edges
10. `DiaryController` - 11 edges

## Surprising Connections (you probably didn't know these)
- `PHP Coding Rules` --semantically_similar_to--> `Conventions & Style`  [INFERRED] [semantically similar]
  CLAUDE.md → .claude/skills/laravel-best-practices/rules/style.md
- `Laravel Pint Code Formatter Rules` --semantically_similar_to--> `Conventions & Style`  [INFERRED] [semantically similar]
  CLAUDE.md → .claude/skills/laravel-best-practices/rules/style.md
- `PHPUnit Testing Rules` --semantically_similar_to--> `Testing Best Practices`  [INFERRED] [semantically similar]
  CLAUDE.md → .claude/skills/laravel-best-practices/rules/testing.md
- `Subagent Delegation Pattern` --semantically_similar_to--> `Parallel Subagent Dispatch Pattern`  [INFERRED] [semantically similar]
  .ai/skills/deploying-laravel-cloud/SKILL.md → .claude/skills/graphify/SKILL.md
- `Agentic Development with Laravel Boost` --semantically_similar_to--> `Laravel Boost Guidelines (Foundation Rules)`  [INFERRED] [semantically similar]
  README.md → CLAUDE.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Laravel Best Practices Rule Index Group** — _claude_skills_laravel_best_practices_skill_doc, _claude_skills_laravel_best_practices_rules_advanced_queries_doc, _claude_skills_laravel_best_practices_rules_architecture_doc, _claude_skills_laravel_best_practices_rules_blade_views_doc, _claude_skills_laravel_best_practices_rules_caching_doc, _claude_skills_laravel_best_practices_rules_collections_doc [EXTRACTED 1.00]
- **graphify Reference Documentation Set** — _claude_skills_graphify_skill_doc, _claude_skills_graphify_references_add_watch_doc, _claude_skills_graphify_references_exports_doc, _claude_skills_graphify_references_extraction_spec_doc, _claude_skills_graphify_references_github_and_merge_doc, _claude_skills_graphify_references_hooks_doc, _claude_skills_graphify_references_query_doc, _claude_skills_graphify_references_transcribe_doc, _claude_skills_graphify_references_update_doc [EXTRACTED 1.00]
- **Context/Cost Efficiency Mechanisms Across Skills** — _ai_skills_deploying_laravel_cloud_skill_subagent_delegation, _claude_skills_graphify_skill_subagent_dispatch_pattern, _claude_skills_graphify_skill_extraction_cache_mechanism [INFERRED 0.75]
- **After-Commit Transaction Safety Pattern** — _claude_skills_laravel_best_practices_rules_events_notifications_shoulddispatchaftercommit, _claude_skills_laravel_best_practices_rules_events_notifications_aftercommit_on_notifications, _claude_skills_laravel_best_practices_rules_mail_aftercommit_mailables_in_transactions [INFERRED 0.85]
- **Secrets Management Pattern** — _claude_skills_laravel_best_practices_rules_config_env_only_in_config_files, _claude_skills_laravel_best_practices_rules_config_encrypted_env_external_secrets, _claude_skills_laravel_best_practices_rules_security_keep_secrets_out_of_code, _claude_skills_laravel_best_practices_rules_security_encrypt_sensitive_database_fields [INFERRED 0.80]
- **Reliable Queue Dispatch Pattern** — _claude_skills_laravel_best_practices_rules_events_notifications_always_queue_notifications, _claude_skills_laravel_best_practices_rules_mail_shouldqueue_mailable_class, _claude_skills_laravel_best_practices_rules_queue_jobs_implement_shouldbeunique [INFERRED 0.75]

## Communities (56 total, 6 thin omitted)

### Community 0 - "composer.json"
Cohesion: 0.05
Nodes (42): pestphp/pest-plugin, php-http/discovery, autoload, autoload-dev, psr-4, psr-4, config, allow-plugins (+34 more)

### Community 1 - "Architecture Best Practices"
Cohesion: 0.07
Nodes (24): addSelect() Subquery Pattern, Compound Index Matching orderBy Order, Advanced Query Patterns, whereIn + Subquery over whereHas, Atomic Locks (Cache::lock / lockForUpdate), Code to Interfaces, Concurrency::run() Parallel Execution, Context Facade (+16 more)

### Community 2 - "Security Best Practices"
Cohesion: 0.08
Nodes (25): Use App::environment() for Environment Checks, Use Constants and Language Files, Use Encrypted Env or External Secrets, env() Only in Config Files, Configuration Best Practices, Batch Related Jobs, Implement ShouldBeUnique, Rate Limit External API Calls in Jobs (+17 more)

### Community 3 - "scripts"
Cohesion: 0.08
Nodes (26): scripts, dev, post-autoload-dump, post-create-project-cmd, post-root-package-install, post-update-cmd, pre-package-uninstall, setup (+18 more)

### Community 4 - "Database Performance Best Practices"
Cohesion: 0.08
Nodes (25): Chunk Large Datasets, Use cursor() for Memory-Efficient Iteration, Add Database Indexes, Always Eager Load Relationships, No Queries in Blade Templates, Prevent Lazy Loading in Development, Database Performance Best Practices, Select Only Needed Columns (+17 more)

### Community 5 - "Project CLAUDE.md (Laravel Boost Guidelines)"
Cohesion: 0.06
Nodes (32): Follow Laravel Naming Conventions, Use Laravel String & Array Helpers, No Inline JS/CSS in Blade, No Unnecessary Comments, Prefer Shorter Readable Syntax, Conventions & Style, Call Event::fake() After Factory Setup, Use Exceptions::fake() to Assert Exception Reporting (+24 more)

### Community 6 - "/graphify Skill"
Cohesion: 0.10
Nodes (21): Checklists for Multi-Step Operations, Laravel Cloud CLI, Deploying with Laravel Cloud CLI (Skill), CLI Flag Combo Convention, Subagent Delegation Pattern, graphify CLAUDE.md Trigger Note, graphify reference: add-watch, graphify reference: exports (+13 more)

### Community 7 - "User.php"
Cohesion: 0.10
Nodes (13): User, ActivityFactory, GoalFactory, static, static, UserFactory, DatabaseSeeder, Illuminate\Database\Console\Seeds\WithoutModelEvents (+5 more)

### Community 8 - "dependencies"
Cohesion: 0.05
Nodes (36): concurrently, @dnd-kit/core, @dnd-kit/modifiers, @dnd-kit/sortable, @dnd-kit/utilities, @inertiajs/react, laravel-vite-plugin, dependencies (+28 more)

### Community 9 - "Events & Notifications Best Practices"
Cohesion: 0.14
Nodes (15): Use afterCommit() on Notifications in Transactions, Always Queue Notifications, Run event:cache in Production Deploy, Implement HasLocalePreference on Notifiable Models, Use On-Demand Notifications for Non-User Recipients, Rely on Event Discovery, Events & Notifications Best Practices, Route Notification Channels to Dedicated Queues (+7 more)

### Community 10 - "Error Handling Best Practices"
Cohesion: 0.29
Nodes (6): Add Context to Exception Classes, Exception Reporting and Rendering, Force JSON Error Rendering for API Routes, Error Handling Best Practices, Use ShouldntReport for Exceptions That Should Never Log, Throttle High-Volume Exceptions

### Community 11 - "Task Scheduling Best Practices"
Cohesion: 0.29
Nodes (7): Use environments() to Restrict Tasks, Use onOneServer() on Multi-Server Deployments, Task Scheduling Best Practices, Use runInBackground() for Concurrent Long Tasks, Use Schedule Groups for Shared Configuration, Use takeUntilTimeout() for Time-Bounded Processing, Use withoutOverlapping() on Variable-Duration Tasks

### Community 12 - "Goals/Index.jsx"
Cohesion: 0.05
Nodes (59): ActivityForm(), HoursStats(), AppLayout(), navigation, formatDuration(), Index(), dayHeading(), HabitGrid() (+51 more)

### Community 13 - "Graphs/Index.jsx"
Cohesion: 0.19
Nodes (8): axisProps, formatClock(), formatHours(), formatShift(), Index(), presets, RoutineTooltip(), viz

### Community 14 - "HTTP Client Best Practices"
Cohesion: 0.33
Nodes (6): Always Set Explicit Timeouts, Fake HTTP Calls in Tests, Handle Errors Explicitly, Use Request Pooling for Concurrent Requests, Use Retry with Backoff for External APIs, HTTP Client Best Practices

### Community 15 - "Routing & Controllers Best Practices"
Cohesion: 0.33
Nodes (6): Use Implicit Route Model Binding, Keep Controllers Thin, Routing & Controllers Best Practices, Use Scoped Bindings for Nested Resources, Type-Hint Form Requests, Use Resource Controllers

### Community 16 - "Validation & Forms Best Practices"
Cohesion: 0.33
Nodes (5): Use the after() Method for Custom Validation, Array vs. String Notation for Rules, Validation & Forms Best Practices, Use Rule::when() for Conditional Validation, Use Form Request Classes

### Community 18 - "TestCase"
Cohesion: 0.40
Nodes (3): Illuminate\Foundation\Testing\TestCase, ExampleTest, TestCase

### Community 24 - "Illuminate\Http\Request"
Cohesion: 0.08
Nodes (15): ActivityController, Controller, GoalController, GraphController, HabitController, QuestionComponentController, QuestionController, TrackHabitController (+7 more)

### Community 41 - "Illuminate\Database\Eloquent\Model"
Cohesion: 0.09
Nodes (8): DiaryResponse, Question, TrackHabit, Carbon\CarbonInterface, Illuminate\Database\Eloquent\Builder, Illuminate\Database\Eloquent\Model, Illuminate\Database\Eloquent\Relations\BelongsTo, Illuminate\Database\Eloquent\Relations\HasMany

### Community 46 - "Diaries/Index.jsx"
Cohesion: 0.23
Nodes (11): DiaryTabs(), tabs, dateTile(), DiaryForm(), formatDate(), groupByMonth(), Index(), monthLabel() (+3 more)

### Community 55 - "Diary"
Cohesion: 0.12
Nodes (7): DiaryController, HandleInertiaRequests, Diary, Illuminate\Database\Eloquent\Relations\BelongsToMany, Illuminate\Database\Eloquent\SoftDeletes, Illuminate\Support\Collection, Inertia\Middleware

## Knowledge Gaps
- **110 isolated node(s):** `php`, `$schema`, `name`, `type`, `description` (+105 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Activity` connect `Illuminate\Http\Request` to `Illuminate\Database\Eloquent\Model`, `User.php`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `Goal` connect `Illuminate\Http\Request` to `Illuminate\Database\Eloquent\Model`, `User.php`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `Diary` connect `Diary` to `Illuminate\Http\Request`, `Illuminate\Database\Eloquent\Model`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `php`, `$schema`, `name` to the rest of the system?**
  _110 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `composer.json` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._
- **Should `Architecture Best Practices` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Should `Security Best Practices` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._