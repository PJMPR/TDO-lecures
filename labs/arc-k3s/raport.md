# ARC + K3s — raport od commita do HTTP

Data: … · repozytorium aplikacji (odnośnik dla prowadzącego): …

Wpisuj własne odczyty. Jeśli czegoś nie zaobserwowano, zapisz to wraz z przyczyną. Nie traktuj schematu, kadru z wykładu ani przewidywania jako pomiaru. Dowody przekaż ustalonym kanałem. W kopii publicznej używaj tylko fikcyjnego `s00000`. Bez prywatnych danych, hostów klastra, tokenów, ciasteczek i kubeconfigów.

## 01 · Dwa obrazy z jednego commita (20 min)

1. **Punkt odniesienia:** ID/link runu na `ubuntu-latest`: … · SHA: … · gdzie w obu obrazach trafia `REVISION` i jak go odczyta HTTP: …
2. **Zmiana wykonawcy:** ustawienie wybierające `tdo-arc`: … · ID/link i SHA nowego runu: … · faktyczny wykonawca w obu jobach: … · czy porównujesz ten sam commit? …
3. **Publikacja:** joby publikujące: … · sposób uwierzytelnienia i uprawnienie do GHCR (tylko nazwy): … · pełne `BACK_A` i `FRONT_A` wpisz w tabeli wydań poniżej.
4. **Anonimowy pull:** widoczność obu pakietów: … · wynik osobnego pobrania obu obrazów po digestach bez poświadczeń: … · dlaczego sam stan `Running` nie jest dowodem? …

| Wydanie | Pełny SHA commita | Run publikacji | Pełny `ghcr.io/…@sha256:…` backendu | Pełny `ghcr.io/…@sha256:…` frontendu |
|---|---|---|---|---|
| A (czy własne, czy para startowa?) | | | | |
| B (inny commit) | | | | |
| C (ostatni push i OIDC) | | | | |

## 02 · Gdzie pracuje runner? (20 min)

5. **Przed startem:** namespace obserwacji w CLI i UI: … · stan puli bez danych cudzych zadań: …
6. **Korelacja:** run / podejście / job: … · `RUNNER_NAME`: … · `POD_NAME` i zgodny wiersz CLI: … · czym `Queued` różniło się od `Pending`? …
7. **Headlamp:** ten sam pod w Workloads → Pods i w CLI: … · węzeł (zanonimizowany), faza, `Ready`: … · czas odczytu: …
8. **Po zakończeniu:** wynik joba: … · co stało się z konkretnym podem: … · co nadal przyjmuje zadania? …

## 03 · Pierwsze wdrożenie ręczne (60 min)

9. **Deployment backendu:** ścieżka w `k8s/` i digest: … · selektor vs etykieta: … · wynik rolloutu: … · przebieg `started`/`ready`/restartów: … · budżet startu i jego uzasadnienie: …
10. **Sam backend:** port Service i `targetPort`: … · gotowość endpointu: … · lokalna ścieżka `backend:http/proxy/version`, HTTP, `component`, `git_sha`, `hostname` (i `message`, tylko jeśli ustawiono `MESSAGE`): … · czy frontend już istniał? …
11. **Frontend:** ścieżki obu manifestów: … · gotowość: … · lokalny port: … · własny SHA z `/revision.txt` i backendowy z `/api/version`: … · który proces rozwiązuje nazwę `backend`? …
12. **Próba sond:** przed ustawieniem pierwszego znacznika włącz `kubectl --namespace "$NS" events --for "pod/$POD" --watch`. Wpisz odczyty przed zmianą, w trakcie i po naprawie. Które zdarzenie kubeleta odpowiada spadkowi gotowości, a które restartowi? Co w tym czasie zwracały HTML i `/api/version` przez tunel? …

| Komponent | CPU i RAM: requests / limits | startupProbe: ścieżka, okres, próg | readinessProbe: ścieżka, okres, próg | livenessProbe: ścieżka, okres, próg |
|---|---|---|---|---|
| backend | | | | |
| frontend | | | | |

| Próba na backendzie | UID | `started` / `Ready` | `restartCount` | Gotowy endpoint? | Zdarzenie i/lub wynik HTTP |
|---|---|---|---:|---|---|
| Przed awarią | | | | | |
| `/readyz` niedostępne | | | | | |
| Po naprawie readiness | | | | | |
| `/healthz` niedostępne po starcie | | | | | |
| Po restarcie i powrocie | | | | | |

## 04 · Dwie strategie pod ruchem (40 min)

13. **Punkt przywracania:** para A i B w tabeli wydań · gdzie zachowano A: … · koszt dodatkowego poda a wolna kwota: … · próbka kontrolna (UTC, HTTP, SHA A, pod): …
14. **RollingUpdate A → B:** czas `apply` i końca rolloutu (UTC): … · które pody były jednocześnie gotowe w EndpointSlice? … · jakie pary SHA/pod odpowiedziały w tym oknie? … · status rolloutu: …
15. **Recreate A → B:** potwierdzenie gotowego A przed zmianą: … · czas `apply` i końca rolloutu (UTC): … · okres bez gotowego backendu i odpowiadające mu wiersze z Nginx: … · po pomiarze potwierdzenie pełnej pary B: …
16. **Powrót do A:** faktyczne digesty i strategia obu Deploymentów: … · obie gotowości: … · kody i SHA z HTTP po przywróceniu: …

Dołącz dwie zanonimizowane serie (`rolling.log`, `recreate.log`) lub ich wycinki sprzed zmiany, z jej przebiegu i po niej. Warunki wspólne: ten sam `kubectl proxy` (lub `port-forward` frontendu) i URL `http://127.0.0.1:8001/api/v1/namespaces/$NS/services/frontend:http/proxy/api/version`, pauza `--interval 1`, limit pojedynczego żądania `--max-time 2` i limit całej serii (domyślnie 90 s). Faktyczne wartości: …

Jeden wiersz TSV to czas rozpoczęcia w UTC, kod, `git_sha` i pod (`hostname`) z **jednego** żądania. Pełne odpowiedzi 5xx wlicz według kodu, nawet bez JSON; `000` oznacza brak kompletnej odpowiedzi, nie kod HTTP. Zliczenia z wcześniejszych nagrań i kadrów nie są wynikami tych serii.

Wklej zliczenia `liczba / kod / SHA / pod` z **całych** plików (polecenie `awk` w zadaniu 15): …

| Strategia | Czas pomiaru UTC od–do | Liczba prób | 200 z SHA A | 200 z SHA B | Inne 200 | 5xx wg kodu | Inne kody HTTP | 000 |
|---|---|---:|---:|---:|---:|---|---|---:|
| RollingUpdate | | | | | | | | |
| Recreate | | | | | | | | |

Czy w obu wierszach suma kategorii zgadza się z liczbą zapisanych prób? … Której gwarancji nie można wyprowadzić ze skończonej liczby próbek? …

## 05 · Od odczytu do deployu OIDC (35 min)

17. **Job czytelnika:** link/ID ręcznego runu: … · potwierdzenie odczytu własnej listy podów: … · minimalny czasownik RBAC i zasób: … · potwierdzenie usunięcia repozytoryjnego `K3S_READ_TOKEN` po próbie (bez wartości): …
18. **OIDC:** job i Environment: … · oczekiwany odbiorca: … · tożsamość z `auth whoami` po anonimizacji: … · `can-i patch deployments` w swoim namespace / `kube-system`: … / … · co powiązało job z przydziałem? …
19. **Deploy:** link do czterech własnych manifestów i workflow: … · wyjścia `needs` vs obrazy w obu Deploymentach: … · wynik obu rolloutów: … · w jobie OIDC: SHA z backendu (`/version`), frontendu (`/revision.txt`) i z jego `/api/version`: …
20. **Odbiór pushu:** link/ID runu: … · wiersz C tabeli wydań uzupełniony: … · czy po pushu było konieczne ręczne `apply`? … · co potwierdza każdy z poniższych odczytów? …

| Odczyt po ostatnim pushu | HTTP | Pełny SHA z odpowiedzi | Porównanie z `GITHUB_SHA` |
|---|---:|---|---|
| Laptop → `kubectl proxy` → backend `/version` | | | |
| Laptop → ten sam `kubectl proxy` → `frontend:http/proxy/revision.txt` | | | |
| Laptop → ten sam frontend → `/api/version` | | | |

Na koniec: aplikacja gotowa do odbioru, proxy i port-forward zakończone, sesja Headlamp zamknięta: …
