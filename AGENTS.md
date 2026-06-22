# AGENTS.md — Coding Standard & Guidelines
# Every line of code written or modified must follow this standard.
# No exceptions, no shortcuts, not even for small fixes.

## PROJECT STACK
- React (functional components + hooks only)
- Ant Design v5 (antd)
- JavaScript (or TypeScript — adjust where noted)
- Vite
- Redux Toolkit (or your state manager — adjust if different)
- React Router v6+

---

## 1. FILE & FOLDER STRUCTURE

Follow a feature-first, domain-driven structure. Every feature is 
self-contained. Shared things live in shared folders. Nothing leaks 
across domains unless it goes through shared/.

src/
├── app/                        # App entry, global providers, router setup
│   ├── App.jsx
│   ├── router.jsx              # All routes defined here with lazy loading
│   └── providers.jsx           # Combined providers (Redux, ConfigProvider, etc.)
│
├── features/                   # One folder per domain/feature
│   └── assets/
│       ├── components/         # UI components used only in this feature
│       ├── hooks/              # Custom hooks used only in this feature
│       ├── pages/              # Route-level page components
│       ├── services/           # API calls for this feature
│       ├── utils/              # Helpers specific to this feature
│       ├── constants.js        # Feature-level constants
│       └── index.js            # Public API — export only what other features need
│
├── shared/                     # Truly reusable across all features
│   ├── components/             # Generic UI: DataTable, PageHeader, StatusBadge
│   ├── hooks/                  # useDebounce, usePagination, usePermission
│   ├── services/               # Base API client, interceptors
│   ├── utils/                  # formatDate, formatCurrency, parseError
│   └── constants/              # App-wide constants, enums, roles, statuses
│
├── config/
│   ├── api.js                  # All endpoint paths and base URL
│   └── app.js                  # App-level config (pagination defaults, etc.)
│
├── store/                      # Redux store, slices, selectors
│   ├── index.js
│   └── slices/
│
├── styles/                     # Global styles, antd theme tokens
│   ├── global.css
│   └── theme.js                # antd ConfigProvider theme object
│
└── assets/                     # Static images, icons, fonts

Rules:
- Features must not import directly from other feature folders.
  Inter-feature sharing goes through shared/ or the feature's index.js.
- No component files floating loose in src/ root.
- No logic inside page-level components — pages only compose and 
  pass props down. All logic lives in hooks and services.
- One component per file. Filename matches the component name exactly.

---

## 2. REACT STANDARDS

### Components
- Functional components with hooks ONLY. Never class components.
- One component per file. File name = component name in PascalCase.
- Keep components focused on ONE responsibility. If a component does 
  data fetching AND complex formatting AND rendering → split it.
- Separate container logic from presentational rendering:
  - Container/smart component: fetches data, holds state, passes props
  - Presentational/dumb component: receives props, renders JSX, no side effects
- Prefer composition over nesting: build small focused components and 
  compose them, rather than one large deeply nested component.
- Always destructure props in the function signature:
  ✅ function UserCard({ name, isActive, onEdit })
  ❌ function UserCard(props) { props.name }

### Props
- Boolean props must use is/has/should/can prefix:
  isLoading, hasError, isOpen, canEdit, shouldRefetch
- Event handler props must use on prefix:
  onSave, onClose, onRowSelect
- Implement handler functions with handle prefix:
  handleSave, handleClose, handleRowSelect
- Provide default values for all optional props.
- Never pass more props than a component needs. If you're passing 5+
  props from one component to a grandchild, refactor with Context or
  restructure the component tree.

### State Management
- useState: local, component-specific, simple values
- useReducer: local state with multiple related sub-values or 
  complex transitions (e.g. multi-step forms)
- Context API: shared state for a feature or subtree (theme, auth user,
  permissions, feature-level shared data)
- Redux Toolkit: global app state that multiple features read/write
  (user session, global notifications, cross-feature data)
- Never duplicate state — if a value can be derived from existing 
  state or props, compute it inline or with useMemo. Do not store 
  derived values in useState.
- Never mutate state directly. Always use immutable patterns:
  ✅ setState(prev => ({ ...prev, key: value }))
  ✅ setState(prev => prev.filter(item => item.id !== id))
  ❌ state.items.push(newItem)

### Hooks
- Never call hooks conditionally or inside loops.
- Custom hooks must start with use: useAssetForm, usePagination.
- Extract any logic used in 2+ components into a custom hook in 
  shared/hooks/ or the feature's hooks/ folder.
- useEffect must only be used for synchronizing with external systems 
  (API calls on mount, subscriptions, DOM manipulation). Never use 
  useEffect to react to user events — that belongs in event handlers.
- Every useEffect must have an explicit, correct dependency array.
  Never use an empty array as a shortcut to run once — be intentional 
  and document why if truly empty.
- Every useEffect that sets up a listener, timer, WebSocket, or 
  subscription MUST return a cleanup function.
- Use useRef for values that must persist across renders without 
  triggering re-renders (timers, previous values, DOM refs).
  Never use useRef as a workaround for stale closures — fix the 
  dependency array instead.

### Keys in Lists
- Every rendered list item must have a unique, stable key.
- NEVER use array index as key for lists that can be reordered, 
  filtered, or have items added/removed.
- Use the item's actual unique ID from the data: key={item.id}

### Error Boundaries
- Wrap every route-level page in an ErrorBoundary component.
- Wrap any third-party or risky component in an ErrorBoundary.
- ErrorBoundary must show a user-friendly fallback, not a blank screen.

---

## 3. PERFORMANCE STANDARDS

### Memoization
- React.memo: wrap a component when it renders with the same props 
  frequently due to parent re-renders. Do not wrap everything blindly.
- useCallback: wrap every function passed as a prop to a child 
  component, or used as a useEffect dependency.
- useMemo: wrap every expensive calculation (sorts, filters, derived 
  data from large arrays) that is used in render. Do not useMemo for 
  cheap operations — it adds overhead.
- Rule of thumb: measure first with React DevTools Profiler. 
  Optimize what the profiler shows is slow, not what feels slow.

### Code Splitting & Lazy Loading
- ALL route-level page components must use React.lazy + Suspense.
  No exceptions. Every route is a separate chunk.
- Heavy non-critical components (rich text editors, chart libraries, 
  map components) must also be lazy loaded with dynamic import.
- Suspense fallback must be a proper skeleton/spinner, not null.
- Configure Vite manualChunks to separate vendor libraries:
  React, ReactDOM, antd, Redux, Axios each in their own chunk.

### Virtualization
- Any list rendering more than 50 items must use a virtualization 
  library (react-window or @tanstack/virtual) — never render the 
  full list into the DOM.

### Avoiding Unnecessary Re-renders
- Never define objects, arrays, or functions inline in JSX:
  ❌ <Component style={{ margin: 0 }} />   → define outside or use CSS
  ❌ <Component onSave={() => save(id)} />  → wrap with useCallback
  ❌ <Component filters={{ active: true }}/> → useMemo or define outside
- Keep Context values stable. If a Context provides an object, 
  memoize it with useMemo so it doesn't change reference every render.
- Split large Contexts into smaller, focused ones so consumers don't 
  re-render for changes they don't care about.

### Bundle Size
- Never import an entire library when only one function is needed:
  ❌ import _ from 'lodash'
  ✅ import debounce from 'lodash/debounce'
- Audit bundle with vite-bundle-visualizer before major releases.
- Keep total initial JS payload under 200KB gzipped for fast mobile load.

### Images & Assets
- All images must have explicit width and height attributes.
- All non-critical images must have loading="lazy".
- Use WebP format for all images where possible.
- Never import large image assets directly into components — serve 
  from /public or a CDN.

### Concurrent React Features
- Use useTransition for non-urgent state updates (search filtering, 
  tab switching) to keep the UI responsive:
  const [isPending, startTransition] = useTransition()
- Use useDeferredValue for values derived from fast-changing inputs 
  to defer expensive re-renders.

---

## 4. ANT DESIGN v5 STANDARDS

### Icons
- ALWAYS import icons individually from @ant-design/icons:
  ✅ import { EditOutlined } from '@ant-design/icons'
  ❌ import { Icon } from 'antd'

### Forms
- ALWAYS use Form + Form.useForm(). Never Form.create().
- Every Form.Item that captures user input MUST have a name prop.
- Use antd's built-in rules for validation before writing custom logic:
  rules={[{ required: true }, { type: 'email' }, { max: 100 }]}
- Custom validation only when antd rules can't cover the requirement.

### Modal / Drawer / Dropdown / Tooltip / Select / Popover
- ALWAYS use the open prop. NEVER use visible (deprecated in v5).
  ✅ <Modal open={isOpen} />
  ❌ <Modal visible={isOpen} />

### Buttons
- Use danger={true} for destructive actions. NEVER type="danger".
  ✅ <Button danger>Delete</Button>
  ❌ <Button type="danger">Delete</Button>

### Tables
- Every Table MUST have rowKey pointing to a unique field:
  ✅ <Table rowKey="id" />
  ✅ <Table rowKey={(record) => record.uuid} />
  ❌ <Table />   ← missing rowKey
- For tables with 50+ rows, enable virtual scrolling or pagination.
- Column definitions must be defined outside the component 
  (or memoized) — never inline in JSX.

### Notifications & Messages (antd v5)
- Use App.useApp() to get message and notification instances inside 
  components. Never use the static antd message/notification in 
  component bodies — they break in antd v5's context model.
```jsx
  const { message, notification } = App.useApp()
```
- The root App component must be wrapped in antd's <App> provider.

### Theming & Styling
- ALL theming is done via ConfigProvider theme tokens. Never override 
  antd internal classes with CSS selectors (.ant-btn, .ant-modal, etc.)
  and never use !important.
- All custom colors referenced in components must come from the antd 
  design token system or CSS variables defined in styles/theme.js.

### Layout
- Use antd's Space, Flex, Row/Col for spacing and alignment.
- Never wrap antd components in unnecessary divs just for margin/padding.
  ✅ <Space size="middle"><Button/><Button/></Space>
  ❌ <div style={{ display: 'flex', gap: 8 }}><Button/><Button/></div>
- Use antd's Grid responsive props (xs, sm, md, lg, xl) instead of 
  custom CSS breakpoints.

---

## 5. CLEAN CODE STANDARDS

### General Rules
- Every function does ONE thing. If you're writing "and" in its 
  description, split it.
- No function longer than 30 lines. If it's longer, extract helpers.
- No file longer than 200 lines where a logical split is possible.
- No nested ternary operators in JSX (more than 1 level).
  Extract to a variable or a sub-component instead:
  ✅ const content = isLoading ? <Spin /> : <DataView />
  ❌ {isLoading ? <Spin /> : hasError ? <Error /> : <DataView />}
- No commented-out code anywhere. It belongs in git history, not source.
- No console.log, console.warn, console.error in source code.
  Use a logger utility (src/shared/utils/logger.js) that is a no-op 
  in production.
- No unused imports, variables, functions, or components anywhere.
- No dead code or unreachable code paths.

### Readability
- Name variables and functions for what they mean, not what they are:
  ✅ const activeUserCount = users.filter(u => u.isActive).length
  ❌ const n = users.filter(u => u.isActive).length
- Complex conditions must be extracted to named booleans:
  ✅ const canApprove = user.role === ROLES.ADMIN && !asset.isArchived
  ✅ if (canApprove) { ... }
  ❌ if (user.role === 'admin' && !asset.isArchived) { ... }
- Prefer early returns to reduce nesting:
  ✅ if (!user) return null
  ✅ if (isLoading) return <Spin />
  ❌ deeply nested if/else trees

### JSX Cleanliness
- If a JSX block exceeds 10 lines, it should probably be a component.
- Keep JSX as declarative and flat as possible.
- Boolean rendering must be explicit to avoid rendering "0":
  ✅ {count > 0 && <Badge count={count} />}
  ❌ {count && <Badge count={count} />}   ← renders "0" when count is 0

---

## 6. REUSABILITY & SCALABILITY STANDARDS

### Components
- If JSX of 4+ lines appears in 2 or more files → extract to 
  shared/components/ and import it everywhere.
- Shared components must be generic and configurable via props.
  They must never have business logic baked in.
- Build components with the open/closed principle: open for extension 
  (via props), closed for modification. Use children, render props, 
  or compound component patterns for flexibility.

### Custom Hooks
- If data-fetching logic appears in 2+ components → extract to a hook.
- If form logic appears in 2+ forms → extract to a hook.
- Hooks encapsulate logic and return values. They do not return JSX.
- Each custom hook has a single, clear responsibility.

### Services Layer
- ALL API calls live in src/features/[feature]/services/ or 
  src/shared/services/. Never write fetch/axios calls inline in 
  components or hooks — call a service function.
- The base API client (axios instance, interceptors, error handling, 
  token attachment) lives in src/shared/services/apiClient.js.
  All service files import from this single client.

### Component Composition Patterns
- Use compound components for complex UI that shares state 
  (Tabs, Accordion, Form sections).
- Use render props or children-as-function for flexible wrappers.
- Use custom hooks to share logic, not HOCs — hooks are cleaner.

---

## 7. HARDCODING STANDARDS

### API & Environment
- API base URL: import.meta.env.VITE_API_BASE_URL only.
- All endpoint paths defined in src/config/api.js as named constants:
  export const API = {
    ASSETS: { LIST: '/assets', DETAIL: (id) => `/assets/${id}` }
  }
- Never write raw URL strings in components, hooks, or services.
- All environment variables documented in .env.example with 
  placeholder values and comments explaining each one.

### Constants
- All application-level string constants (statuses, roles, types) 
  live in src/shared/constants/:
  export const ROLES = { ADMIN: 'admin', VIEWER: 'viewer' }
  export const ASSET_STATUS = { ACTIVE: 'active', ARCHIVED: 'archived' }
- Feature-level constants live in src/features/[feature]/constants.js
- Never write magic strings or numbers inline in components.
- All magic numbers replaced with named constants:
  ✅ const MAX_FILE_SIZE_MB = 10
  ✅ const DEFAULT_PAGE_SIZE = 20
  ❌ if (file.size > 10485760)
  ❌ pageSize={20}

### Styles & Colors
- No hardcoded color hex/rgb values in JSX or component files.
- All colors reference antd design tokens via ConfigProvider or 
  CSS variables defined in styles/global.css.

---

## 8. NAMING STANDARDS

| Type | Convention | Example |
|---|---|---|
| Component files | PascalCase | UserCard.jsx, AssetTable.jsx |
| Hook files | camelCase with use prefix | useAssetForm.js |
| Service files | camelCase | assetService.js |
| Util files | camelCase | formatDate.js |
| Constant files | camelCase | appConstants.js |
| Constant values | UPPER_SNAKE_CASE | MAX_UPLOAD_SIZE |
| Folders | kebab-case | user-management/, shared-components/ |
| Boolean props | is/has/should/can prefix | isLoading, hasPermission |
| Event handler props | on prefix | onSave, onClose |
| Handler implementations | handle prefix | handleSave, handleClose |
| Redux actions | camelCase verb-noun | fetchAssets, updateUser |
| Redux slices | camelCase noun | assetSlice, userSlice |

---

## 9. SECURITY STANDARDS

### XSS Prevention
- Never use dangerouslySetInnerHTML unless absolutely required (e.g. 
  rich text from a trusted CMS). If used, ALWAYS sanitize with 
  DOMPurify first:
  import DOMPurify from 'dompurify'
  <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
- Never bind untrusted user data directly into HTML attributes that 
  accept URLs (href, src, action, formAction) without validation. 
  Always validate that the value starts with https://:
  ✅ if (url.startsWith('https://')) return url
  ❌ <a href={userProvidedUrl}>
- Never use ref.current.innerHTML = userContent. Use React rendering.
- Avoid eval(), new Function(), or setTimeout(string). Never execute 
  dynamic strings as code.

### Authentication & Authorization
- Never store auth tokens in localStorage. Use httpOnly cookies 
  (handled server-side) or in-memory storage (Redux) only.
- Never store sensitive user data (passwords, full SSNs, card numbers) 
  in component state or Redux.
- Always validate user permissions on the backend. Frontend permission 
  checks are UX only — never security gates.
- Implement route guards that check authentication state before 
  rendering protected pages. Redirect to login if unauthenticated.
- Token refresh logic must be centralized in the API client interceptor, 
  never scattered across components.

### Environment & Secrets
- No API keys, secrets, or credentials anywhere in source code.
- All secrets in .env files. .env must be in .gitignore.
- Only VITE_ prefixed variables are exposed to the browser. 
  Sensitive server-only values must never use the VITE_ prefix.
- Never log auth tokens, user passwords, or PII to the console.

### Dependencies
- Run npm audit before every release. Fix high/critical vulnerabilities.
- Never install packages from unknown or untrusted sources.
- Keep antd, React, and all major dependencies within one major 
  version of latest.

### Input Handling
- All user inputs that are sent to the API must be validated both 
  on the frontend (antd Form rules) and expected to be validated 
  on the backend. Frontend validation is UX, not security.
- Use antd Form's built-in validation rules as the first line of 
  input constraint.

---

## 10. ACCESSIBILITY (a11y) STANDARDS

- Every <img> must have a descriptive alt attribute.
  Decorative images use alt="".
- Every icon-only interactive element must have an aria-label:
  <Button icon={<EditOutlined />} aria-label="Edit asset" />
- Never use div, span, or li as clickable elements where a button 
  or anchor fits. Use semantic HTML.
- Every form input must be associated with a visible or aria label.
  antd Form.Item handles this when name and label are both set.
- Modals and Drawers must have a meaningful title prop for screen 
  readers.
- Maintain a logical focus order. Do not trap focus unexpectedly.
- Color alone must not be the only indicator of state (use icons or 
  text alongside color for status indicators).

---

## 11. STATE MANAGEMENT PATTERNS

### Local vs Global State Decision
Ask these questions in order:
1. Is this state used only in this component? → useState
2. Is this state shared within a feature's component tree? → Context
3. Is this state shared across multiple features or the whole app? → Redux

### Redux Toolkit Rules
- Use createSlice for every piece of global state.
- Use createAsyncThunk for all async operations.
- Selectors must be defined alongside the slice, not inline in 
  components:
  ✅ const assets = useSelector(selectActiveAssets)
  ❌ const assets = useSelector(state => state.assets.items.filter(...))
- Never put non-serializable values in Redux state 
  (functions, class instances, Dates — store as ISO strings).
- Keep Redux state normalized for relational data (store by ID, 
  not as nested arrays).

---

## 12. API & DATA FETCHING PATTERNS

- All API calls return consistent shapes. Wrap with a handler that 
  normalizes errors into a standard format.
- Loading, error, and success states must always be handled. 
  Never fire an API call and render nothing on error.
- Loading states: use antd Skeleton for content areas, 
  antd Spin for overlay states.
- Error states: show a user-friendly message using antd Result or 
  a toast via message.error(). Log the actual error to the logger.
- Use abort controllers or cancellation tokens for API calls inside 
  useEffect to prevent state updates on unmounted components:
```js
  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [id])
```
- Debounce search inputs before firing API calls:
  ✅ Minimum 300ms debounce on any keystroke-triggered API call.

---

## 13. ERROR HANDLING STANDARDS

- Every async operation must have a try/catch.
- Errors must be caught at the service layer and rethrown in a 
  normalized format: { message, code, details }
- Component-level errors are caught by the nearest ErrorBoundary.
- User-facing error messages must be human-readable. Never show 
  raw API error strings or stack traces to the user.
- Log errors to logger.error() with context (which component, 
  which action, which user if applicable).

---

## FINAL CHECKLIST — BEFORE COMPLETING ANY TASK

Before considering any task done, verify:

[ ] No console.log, console.warn, or console.error in src/
[ ] No unused imports, variables, functions, or components
[ ] No hardcoded URLs, strings, colors, or magic numbers
[ ] No inline functions or objects passed as JSX props
[ ] Every useEffect has a correct dependency array and cleanup
[ ] Every list has a stable, unique key (not array index)
[ ] All antd components use v5 props (open not visible, etc.)
[ ] All forms use useForm(), all Form.Items have name prop
[ ] All Tables have rowKey set
[ ] No antd style overrides via CSS selectors or !important
[ ] No dangerouslySetInnerHTML without DOMPurify sanitization
[ ] No auth tokens or secrets in state, localStorage, or source code
[ ] All new components follow naming conventions
[ ] All new files are in the correct folder per the structure above
[ ] No file exceeds 200 lines where a split is reasonable
[ ] No function exceeds 30 lines
[ ] npm run lint passes with zero errors
[ ] npm run build passes with zero warnings