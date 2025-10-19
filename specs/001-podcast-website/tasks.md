---
description: "Task list template for feature implementation"
---

# Tasks: 现代播客网站

**Input**: Design documents from `/specs/001-podcast-website/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/, prototype/

**Tests**: Test tasks are MANDATORY per constitution principles. All features must include comprehensive unit and integration tests following TDD practices.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

**⚠️ Prototypes Exist**: Frontend implementation MUST match prototypes 1:1. Prototype restoration tasks are included for all UI components.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions
- **Web app**: `backend/src/`, `frontend/src/`
- Paths shown below follow plan.md structure

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create project structure per implementation plan (backend/, frontend/, docker/)
- [X] T002 Initialize backend Node.js project with TypeScript 5.8+ in backend/package.json
- [X] T003 Initialize frontend React project with Vite in frontend/package.json
- [X] T004 [P] Configure backend TypeScript config in backend/tsconfig.json
- [X] T005 [P] Configure frontend TypeScript config in frontend/tsconfig.json
- [X] T006 [P] Setup TailwindCSS 3.4+ configuration in frontend/tailwind.config.js
- [X] T007 [P] Configure ESLint and Prettier for backend in backend/.eslintrc.js
- [X] T008 [P] Configure ESLint and Prettier for frontend in frontend/.eslintrc.js
- [X] T009 Setup Docker configuration in docker/docker-compose.yml
- [X] T010 [P] Create backend Dockerfile in docker/Dockerfile.backend
- [X] T011 [P] Create frontend Dockerfile in docker/Dockerfile.frontend

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T012 Setup Prisma ORM configuration in backend/prisma/schema.prisma
- [X] T013 Create database schema based on data-model.md in backend/prisma/schema.prisma
- [X] T014 Setup Redis configuration for session management in backend/src/config/redis.ts
- [X] T015 [P] Implement JWT authentication middleware in backend/src/middleware/auth.ts
- [X] T016 [P] Implement CORS middleware in backend/src/middleware/cors.ts
- [X] T017 [P] Setup Express server configuration in backend/src/server.ts
- [X] T018 [P] Create shared TypeScript types from contracts/types.ts in backend/src/types/index.ts
- [X] T019 [P] Copy shared TypeScript types to frontend/src/types/index.ts
- [X] T020 Setup error handling middleware in backend/src/middleware/error.ts
- [X] T021 Configure environment variables in backend/.env and frontend/.env
- [X] T022 Setup database connection and migration scripts in backend/src/config/database.ts
- [X] T023 [P] Create base API response utilities in backend/src/utils/response.ts
- [X] T024 [P] Setup React Router configuration in frontend/src/App.tsx
- [X] T025 [P] Create base layout components in frontend/src/components/layout/Layout.tsx

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - 用户注册和登录 (Priority: P1) 🎯 MVP

**Goal**: 用户可以注册账户、登录系统、管理会话，为个性化功能提供基础

**Independent Test**: 可以通过创建新账户、登录、退出登录的完整流程独立测试，验证用户身份管理功能正常工作

### Tests for User Story 1 (MANDATORY - TDD Required) ⚠️

**NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T026 [P] [US1] Contract test for /auth/register endpoint in backend/tests/integration/auth.test.ts
- [X] T027 [P] [US1] Contract test for /auth/login endpoint in backend/tests/integration/auth.test.ts
- [X] T028 [P] [US1] Contract test for /auth/logout endpoint in backend/tests/integration/auth.test.ts
- [X] T029 [P] [US1] Unit test for User model in backend/tests/unit/models/user.test.ts
- [X] T030 [P] [US1] Unit test for AuthService in backend/tests/unit/services/auth.test.ts
- [X] T031 [P] [US1] Integration test for user registration flow in backend/tests/integration/user-registration.test.ts
- [X] T032 [P] [US1] Frontend component test for LoginForm in frontend/tests/components/LoginForm.test.tsx
- [X] T033 [P] [US1] Frontend component test for RegisterForm in frontend/tests/components/RegisterForm.test.tsx

### Implementation for User Story 1

- [X] T034 [P] [US1] Create User model in backend/src/models/user.ts
- [X] T035 [US1] Implement AuthService with bcrypt password hashing in backend/src/services/auth.ts
- [X] T036 [US1] Implement user registration endpoint in backend/src/api/auth.ts
- [X] T037 [US1] Implement user login endpoint in backend/src/api/auth.ts
- [X] T038 [US1] Implement user logout endpoint in backend/src/api/auth.ts
- [X] T039 [US1] Add input validation for auth endpoints in backend/src/validators/auth.ts
- [X] T040 [P] [US1] Create authentication context in frontend/src/contexts/AuthContext.tsx
- [X] T041 [P] [US1] Create useAuth hook in frontend/src/hooks/useAuth.ts
- [X] T042 [P] [US1] Create API service for authentication in frontend/src/services/authService.ts

### Frontend UI for User Story 1 (Prototype Restoration)

- [X] T043 [US1] Restore prototype 02-login.html 1:1 in frontend/src/pages/auth/LoginPage.tsx
  - Match all colors from prototype/DESIGN_SPEC.md color palette
  - Match all typography specifications (text-4xl, font-bold, etc.)
  - Match all spacing values (p-6, mb-4, etc.)
  - Implement all interactive states (hover:bg-primary-600, focus:ring-2, etc.)
  - Match responsive breakpoints and behavior (md:, lg: prefixes)
  - Include password toggle, form validation, loading states
- [X] T044 [US1] Restore prototype 03-register.html 1:1 in frontend/src/pages/auth/RegisterPage.tsx
  - Match password strength indicator styling and behavior
  - Match form validation UI states
  - Implement social login button styling
  - Match error message styling and positioning
- [X] T045 [US1] Create reusable form components in frontend/src/components/ui/
  - Input.tsx with icon support (matches prototype input styling)
  - Button.tsx with primary/secondary variants (matches prototype button classes)
  - FormField.tsx with label and error states

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - 浏览播客内容 (Priority: P1)

**Goal**: 用户可以浏览首页推荐内容、访问频道列表、查看频道详情和播放音频节目

**Independent Test**: 可以通过访问首页、浏览频道列表、进入频道详情页面的完整流程独立测试，验证内容展示和导航功能正常工作

### Tests for User Story 2 (MANDATORY - TDD Required) ⚠️

- [X] T046 [P] [US2] Contract test for /channels endpoint in backend/tests/integration/channels.test.ts
- [X] T047 [P] [US2] Contract test for /channels/:id endpoint in backend/tests/integration/channels.test.ts
- [X] T048 [P] [US2] Contract test for /episodes/:id endpoint in backend/tests/integration/episodes.test.ts
- [X] T049 [P] [US2] Unit test for PodcastChannel model in backend/tests/unit/models/channel.test.ts
- [X] T050 [P] [US2] Unit test for Episode model in backend/tests/unit/models/episode.test.ts
- [X] T051 [P] [US2] Unit test for ChannelService in backend/tests/unit/services/channel.test.ts
- [X] T052 [P] [US2] Frontend component test for ChannelCard in frontend/tests/components/ChannelCard.test.tsx
- [X] T053 [P] [US2] Frontend component test for EpisodeList in frontend/tests/components/EpisodeList.test.tsx
- [X] T054 [P] [US2] Frontend component test for AudioPlayer in frontend/tests/components/AudioPlayer.test.tsx

### Implementation for User Story 2

- [X] T055 [P] [US2] Create PodcastChannel model in backend/src/models/channel.ts
- [X] T056 [P] [US2] Create Episode model in backend/src/models/episode.ts
- [X] T057 [US2] Implement ChannelService in backend/src/services/channel.ts
- [X] T058 [US2] Implement EpisodeService in backend/src/services/episode.ts
- [X] T059 [US2] Implement channels list endpoint in backend/src/api/channels.ts
- [X] T060 [US2] Implement channel detail endpoint in backend/src/api/channels.ts
- [X] T061 [US2] Implement episode detail endpoint in backend/src/api/episodes.ts
- [X] T062 [US2] Add search functionality in backend/src/api/search.ts
- [X] T063 [P] [US2] Create channel API service in frontend/src/services/channelService.ts
- [X] T064 [P] [US2] Create episode API service in frontend/src/services/episodeService.ts

### Frontend UI for User Story 2 (Prototype Restoration)

- [X] T065 [US2] Restore prototype 01-home.html 1:1 in frontend/src/pages/HomePage.tsx
  - Match hero section gradient styling (bg-gradient-to-r from-primary-500 to-primary-600)
  - Match channel card grid layout (grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4)
  - Implement hover effects for cards (hover:shadow-md hover:-translate-y-1)
  - Match category icons and styling
  - Implement responsive navigation bar
- [X] T066 [US2] Restore prototype 04-channels.html 1:1 in frontend/src/pages/ChannelsPage.tsx
  - Match filter and sort controls styling
  - Implement grid/list view toggle functionality
  - Match pagination component styling
  - Implement subscription button states
- [X] T067 [US2] Restore prototype 05-channel-detail.html 1:1 in frontend/src/pages/ChannelDetailPage.tsx
  - Match channel header layout and statistics display
  - Implement tab navigation styling and behavior
  - Match episode list item styling
  - Implement audio player component styling
- [X] T068 [US2] Create reusable components for User Story 2 in frontend/src/components/
  - ChannelCard.tsx (matches prototype card styling)
  - EpisodeCard.tsx (matches prototype episode item styling)
  - AudioPlayer.tsx (matches prototype player controls)
  - SearchBar.tsx (matches prototype search input styling)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - 个人中心管理 (Priority: P2)

**Goal**: 已登录用户可以管理个人资料、查看订阅频道、收听历史和收藏内容

**Independent Test**: 可以通过登录后访问个人中心、查看订阅列表、管理收藏内容的流程独立测试，验证个人数据管理功能正常工作

### Tests for User Story 3 (MANDATORY - TDD Required) ⚠️

- [X] T069 [P] [US3] Contract test for /profile endpoint in backend/tests/integration/profile.test.ts
- [X] T070 [P] [US3] Contract test for /listen-history endpoint in backend/tests/integration/listen-history.test.ts
- [X] T071 [P] [US3] Unit test for ProfileService in backend/tests/unit/services/profile.test.ts
- [X] T072 [P] [US3] Unit test for ListenHistory model in backend/tests/unit/models/listen-history.test.ts
- [X] T073 [P] [US3] Frontend component test for ProfilePage in frontend/tests/pages/ProfilePage.test.tsx
- [X] T074 [P] [US3] Frontend component test for ActivityTimeline in frontend/tests/components/ActivityTimeline.test.tsx

### Implementation for User Story 3

- [X] T075 [P] [US3] Create ListenHistory model in backend/src/models/listen-history.ts
- [X] T076 [US3] Implement ProfileService in backend/src/services/profile.ts
- [X] T077 [US3] Implement user profile endpoints in backend/src/api/profile.ts
- [X] T078 [US3] Implement listen history tracking in backend/src/api/listen-history.ts
- [X] T079 [US3] Add profile update validation in backend/src/validators/profile.ts
- [X] T080 [P] [US3] Create profile API service in frontend/src/services/profileService.ts
- [X] T081 [P] [US3] Create listen history hooks in frontend/src/hooks/useListenHistory.ts

### Frontend UI for User Story 3 (Prototype Restoration)

- [X] T082 [US3] Restore prototype 06-profile.html 1:1 in frontend/src/pages/ProfilePage.tsx
  - Match sidebar navigation styling and active states
  - Match statistics cards layout (grid grid-cols-2 gap-4)
  - Implement activity timeline styling
  - Match user avatar and edit button positioning
  - Implement chart placeholder styling (bg-gray-50 rounded-lg)
- [X] T083 [US3] Create profile-specific components in frontend/src/components/profile/
  - UserStats.tsx (matches prototype statistics display)
  - ActivityTimeline.tsx (matches prototype activity items)
  - ProfileSidebar.tsx (matches prototype navigation)
  - RecommendedContent.tsx and ListeningStats.tsx (matches prototype recommendation styling)

**Checkpoint**: At this point, User Stories 1, 2 AND 3 should all work independently

---

## Phase 6: User Story 4 - 订阅和收藏功能 (Priority: P3)

**Goal**: 已登录用户可以订阅播客频道和收藏节目，在个人中心管理这些内容

**Independent Test**: 可以通过订阅频道、收藏节目、在个人中心查看订阅和收藏列表的流程独立测试

### Tests for User Story 4 (MANDATORY - TDD Required) ⚠️

- [X] T084 [P] [US4] Contract test for /subscriptions endpoint in backend/tests/integration/subscriptions.test.ts
- [X] T085 [P] [US4] Contract test for /favorites endpoint in backend/tests/integration/favorites.test.ts
- [X] T086 [P] [US4] Unit test for Subscription model in backend/tests/unit/models/subscription.test.ts
- [X] T087 [P] [US4] Unit test for Favorite model in backend/tests/unit/models/favorite.test.ts
- [X] T088 [P] [US4] Unit test for SubscriptionService in backend/tests/unit/services/subscription.test.ts
- [X] T089 [P] [US4] Frontend component test for SubscribeButton in frontend/tests/components/SubscribeButton.test.tsx
- [X] T090 [P] [US4] Frontend component test for FavoriteButton in frontend/tests/components/FavoriteButton.test.tsx

### Implementation for User Story 4

- [X] T091 [P] [US4] Create Subscription model in backend/src/models/subscription.ts
- [X] T092 [P] [US4] Create Favorite model in backend/src/models/favorite.ts
- [X] T093 [US4] Implement SubscriptionService in backend/src/services/subscription.ts
- [X] T094 [US4] Implement FavoriteService in backend/src/services/favorite.ts
- [X] T095 [US4] Implement subscription endpoints in backend/src/api/subscriptions.ts
- [X] T096 [US4] Implement favorites endpoints in backend/src/api/favorites.ts
- [X] T097 [P] [US4] Create subscription API service in frontend/src/services/subscriptionService.ts
- [X] T098 [P] [US4] Create favorites API service in frontend/src/services/favoriteService.ts
- [X] T099 [P] [US4] Create useSubscription hook in frontend/src/hooks/useSubscription.ts
- [X] T100 [P] [US4] Create useFavorites hook in frontend/src/hooks/useFavorites.ts

### Frontend UI for User Story 4 (Prototype Integration)

- [X] T101 [US4] Add subscription functionality to existing ChannelCard components
  - Update frontend/src/components/ChannelCard.tsx with subscribe button states
  - Match prototype subscription button styling (bg-primary-500 vs bg-gray-200)
- [X] T102 [US4] Add favorite functionality to existing EpisodeCard components
  - Update frontend/src/components/EpisodeCard.tsx with favorite button states
  - Match prototype heart icon styling and fill states
- [X] T103 [US4] Update ProfilePage to show subscriptions and favorites
  - Add subscription list view to frontend/src/pages/ProfilePage.tsx
  - Add favorites list view matching prototype styling
- [X] T104 [US4] Create subscription management components in frontend/src/components/subscription/
  - SubscriptionList.tsx (matches prototype list styling)
  - FavoritesList.tsx (matches prototype favorites display)

**Checkpoint**: All user stories should now be independently functional

---

## Phase 7: Prototype Verification & Final UI Polish

**Purpose**: Verify all prototype pages are restored 1:1 and ensure cross-page consistency

- [X] T105 Verify prototype restoration for all pages using prototype/DESIGN_SPEC.md
- [X] T106 [P] Use browser DevTools to measure and compare dimensions against prototypes
- [X] T107 [P] Use color picker to verify hex values match DESIGN_SPEC.md specifications
- [X] T108 [P] Test all interactive states against prototypes (hover, focus, active, disabled)
- [X] T109 [P] Validate responsive breakpoints match prototype behavior on mobile/tablet/desktop
- [X] T110 [P] Verify TailwindCSS classes match prototype specifications exactly
- [X] T111 Cross-page navigation consistency check (header, footer, navigation states)
- [X] T112 Accessibility verification (WCAG 2.2 AA compliance, 44px touch targets)
- [X] T113 Browser compatibility testing (Chrome, Firefox, Safari, Edge)
- [X] T114 Document any intentional deviations from prototypes with justification

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T115 [P] Setup comprehensive unit tests achieving >90% coverage in backend/tests/unit/
- [X] T116 [P] Setup end-to-end tests using Cypress in frontend/tests/e2e/
- [X] T117 [P] Performance optimization - implement caching strategies in backend/src/middleware/cache.ts
- [X] T118 [P] Security hardening - rate limiting in backend/src/middleware/rateLimit.ts
- [X] T119 [P] Add request logging in backend/src/middleware/logger.ts
- [X] T120 [P] Optimize bundle size and code splitting in frontend/vite.config.ts
- [X] T121 [P] Add error boundary components in frontend/src/components/ErrorBoundary.tsx
- [X] T122 [P] Implement loading states and skeletons in frontend/src/components/ui/
- [X] T123 Setup production Docker configuration in docker/docker-compose.prod.yml
- [X] T124 Create deployment scripts and CI/CD configuration
- [X] T125 Run quickstart.md validation and update documentation
- [X] T126 Performance testing - verify <3s load times and <2s audio play delay
- [X] T127 Load testing - verify 1000 concurrent user support

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Prototype Verification (Phase 7)**: Depends on all frontend UI tasks being complete
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Independent of US1
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - May reference US1 auth but independently testable
- **User Story 4 (P3)**: Can start after Foundational (Phase 2) - Integrates with US2 components but independently testable

### Within Each User Story

- Tests MUST be written and FAIL before implementation (TDD mandatory)
- Models before services
- Services before endpoints
- Backend implementation before frontend UI
- Core implementation before prototype restoration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members
- Prototype verification tasks marked [P] can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test for /auth/register endpoint in backend/tests/integration/auth.test.ts"
Task: "Contract test for /auth/login endpoint in backend/tests/integration/auth.test.ts"
Task: "Unit test for User model in backend/tests/unit/models/user.test.ts"
Task: "Frontend component test for LoginForm in frontend/tests/components/LoginForm.test.tsx"

# Launch all models for User Story 1 together:
Task: "Create User model in backend/src/models/user.ts"
Task: "Create authentication context in frontend/src/contexts/AuthContext.tsx"
Task: "Create useAuth hook in frontend/src/hooks/useAuth.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 + User Story 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Authentication)
4. Complete Phase 4: User Story 2 (Content Browsing)
5. **STOP and VALIDATE**: Test both stories independently
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (Basic Auth MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (Content Browsing MVP!)
4. Add User Story 3 → Test independently → Deploy/Demo (Personal Center!)
5. Add User Story 4 → Test independently → Deploy/Demo (Full Feature Set!)
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Authentication)
   - Developer B: User Story 2 (Content Browsing)
   - Developer C: User Story 3 (Personal Center)
3. Stories complete and integrate independently
4. Final integration and prototype verification

---

## Prototype Restoration Requirements

**⚠️ CRITICAL**: All frontend UI tasks must achieve 1:1 restoration of prototypes

### Prototype Pages Mapping
- `01-home.html` → `frontend/src/pages/HomePage.tsx` (User Story 2)
- `02-login.html` → `frontend/src/pages/auth/LoginPage.tsx` (User Story 1)
- `03-register.html` → `frontend/src/pages/auth/RegisterPage.tsx` (User Story 1)
- `04-channels.html` → `frontend/src/pages/ChannelsPage.tsx` (User Story 2)
- `05-channel-detail.html` → `frontend/src/pages/ChannelDetailPage.tsx` (User Story 2)
- `06-profile.html` → `frontend/src/pages/ProfilePage.tsx` (User Story 3)

### Restoration Verification
- Use `prototype/DESIGN_SPEC.md` for exact TailwindCSS class specifications
- Compare rendered output with prototype HTML files
- Verify all interactive states (hover, focus, active, disabled)
- Test responsive behavior at all breakpoints (md:, lg:, xl:)
- Ensure accessibility requirements are met (min-h-[44px], focus:ring-2, etc.)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- **Prototype restoration is mandatory** - frontend must match prototypes exactly
- Use prototype/DESIGN_SPEC.md as the single source of truth for styling
- All TailwindCSS classes must be copied exactly from prototypes