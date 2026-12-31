// 시험용 가짜 스토브 SDK (BaseSDK · OwnershipSDK 겸용). 진짜 3.4.2 와 같은 구조체 · 함수 모양으로 성공 경로를 흉내 낸다.
typedef unsigned short W; typedef unsigned int U; typedef unsigned long long Q;
#pragma pack(push, 4)
typedef struct { W name[32]; U method, code; } R;
typedef struct { R r; const W *msg; int ext; void *ud; } CB;
typedef struct { void *del; const W *id; U game, own; Q date; } O;
typedef struct { void *del; const W *msg; int a, b; } N;
#pragma pack(pop)
#define X __declspec(dllexport)
int _fltused;
static CB ok; static O ls[4]; static N over, shut; static int step, lists;
static void (*fr)(CB *, unsigned char), (*fi)(CB *), (*fo)(CB *, N *), (*fs)(CB *, N *), (*fl)(CB *, O *, U);
static int same(const W *a, const W *b) { while (*a && *a == *b) a++, b++; return *a == *b; }
X void StoveAPI_RestartAppIfNecessaryAsyncEx(const W **p, U ms, unsigned char launch, void *f, void *ud) { fr = f; step = same(p[0], L"LIVE") && same(p[1], L"MAIN") && same(p[2], L"key-1") && ms == 60000 && launch ? 1 : 9; }
X void StoveAPI_BaseInitializeEx(void *f, void *ud) { fi = f; step = 2; }
X void StoveAPI_OverImmersionNotification(void *f, void *ud) { fo = f; }
X void StoveAPI_ShutdownNotification(void *f, void *ud) { fs = f; }
X void StoveAPI_OpenExternalUrl(const W *u, void *f, void *ud) { if (same(u, L"https://store.onstove.com/ko/games/1")) lists = 1; }
X void StoveAPI_RunCallback(void) {
  if (step == 1) { step = 0; fr(&ok, 0); } else if (step == 9) { step = 0; fr(&ok, 1); } else if (step == 2) { step = 0; fi(&ok); }
  if (fo) { void (*f)(CB *, N *) = fo; fo = 0; over.msg = L"한 시간이 지났습니다"; over.a = 1; over.b = 7; f(&ok, &over); }
  if (fs) { void (*f)(CB *, N *) = fs; fs = 0; shut.msg = L"끝"; shut.a = 12; shut.b = 0; f(&ok, &shut); }
  if (fl) { void (*f)(CB *, O *, U) = fl; fl = 0; ls[0].id = L"MAIN"; ls[0].game = 3; ls[0].own = 1; ls[1].id = L"D1"; ls[1].game = 5; ls[1].own = lists ? 1 : 2; ls[2].id = L"D2"; ls[2].game = 5; ls[2].own = 1; f(&ok, ls, 3); }
}
X R StoveAPI_BaseUnInitialize(void) { return ok.r; }
X R StoveAPI_OwnershipInitialize(void) { return ok.r; }
X R StoveAPI_OwnershipUnInitialize(void) { return ok.r; }
X void StoveAPI_OwnershipList(void *f, void *ud) { fl = f; }
void *memcpy(void *d, const void *s, Q n) { char *a = d; const char *b = s; while (n--) *a++ = *b++; return d; }
void *memset(void *d, int c, Q n) { char *a = d; while (n--) *a++ = c; return d; }
