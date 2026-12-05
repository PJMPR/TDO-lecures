# Próbki HTTP i stan podów · 4 grudnia 2026

**Aktualny wykład, druga seria na VPS-ach:** [RollingUpdate](vps-rolling.tsv), [Recreate](vps-recreate.tsv) i [ręczne usunięcie poda](vps-delete.tsv). Jeden wiersz odpowiada jednemu curl wewnątrz `watch --follow`, odczyt przez ten sam `kubectl proxy` do usługi frontendu. UTC na początku żądania, kod HTTP, pełny SHA, nazwa poda demonstracyjnego. `-` oznacza brak pola w odpowiedzi błędu. Zaobserwowano odpowiednio 35 × 200; 15 × 200 i 24 × 502; 15 × 200 i 22 × 502. Poniższe pliki bez przedrostka `vps-` pochodzą z wcześniejszej próby.

**To zapis zakończonej próby sali.** Źródło: `run-20261204T162628Z/student-trial/odbior.json`, `arc-rehearsal/v1`, `scope=room`, `passed=true`, 17:31:02.842–17:37:50.217 UTC. SHA-256 raportu: `f10ab490ea4861eef9b69cb61abb58c480f6244c4064b558728c0fe70069e19b`. Publiczne pliki to wybrane pola, bez nazw kont, przestrzeni i podów. `p1`, `p2`, … to stałe w obrębie raportu aliasy UID podów.

## Policz odpowiedzi bez klastra

[`rolling.tsv`](rolling.tsv) i [`recreate.tsv`](recreate.tsv) zawierają **wszystkie** próbki `GET /api/version` z `http[]` o odpowiednim `stage` i `route=traffic`, w oryginalnej kolejności (przed, w trakcie i po zmianie). Każdy wiersz po nagłówku to jedno żądanie. Format: UTF-8 bez BOM, pojedynczy tabulator między polami, LF na końcu każdego wiersza.

| Kolumna | Znaczenie |
|---|---|
| `utc` | Przybliżony koniec żądania, `YYYY-MM-DDTHH:MM:SS.sssZ`: `startedAt` + monotoniczne `endMs` w milisekundach. |
| `http` | Liczbowy kod odpowiedzi zapisany w `code`. |
| `git_sha` | Pełny 40-znakowy SHA z `commits[release]`, porównany z `git_sha` odpowiedzi backendu. `-` oznacza brak potwierdzonego wydania. |
| `pod` | Alias odpowiadającego backendu z `http[].pod`; `-` oznacza brak ustalonego poda. |

W Bash, po `cd lectures/arc-k3s/pomiary`:

```bash
awk 'NR>1 {n[$2]++} END {for (c in n) print "HTTP", c, n[c] "/" (NR-1)}' rolling.tsv | sort
awk 'NR>1 {n[$2]++} END {for (c in n) print "HTTP", c, n[c] "/" (NR-1)}' recreate.tsv | sort
```

RollingUpdate: **114/114 HTTP 200** (94 z A, 20 z B). Recreate: **43/75 HTTP 200** (7 z A, 36 z B) i **32/75 HTTP 502**. Aby zobaczyć podział według wydania i poda: `awk 'NR>1 {n[$2 " " $3 " " $4]++} END {for (k in n) print k, n[k]}' recreate.tsv | sort`. Są to liczebności próbek, nie procent czasu dostępności między nimi.

### Sprawdzenie eksportu z dossier

Do odczytu próbek wystarczą dwa polecenia `awk` powyżej. Prowadzący mający oryginalny `odbior.json` może dodatkowo sprawdzić jego SHA-256, a następnie porównać kod, wersję i alias poda w każdym wierszu, w oryginalnej kolejności. Uruchom w Bashu w katalogu `pomiary/`, po ustawieniu `REPORT` na ścieżkę do źródła:

```bash
printf '%s  %s\n' f10ab490ea4861eef9b69cb61abb58c480f6244c4064b558728c0fe70069e19b "$REPORT" | sha256sum --check
jq --exit-status '.scope == "room" and .passed == true' "$REPORT"
for etap in rolling recreate; do
  diff <(jq --raw-output --arg etap "$etap" '
    .commits as $wersje | .http[] | select(.stage==$etap and .route=="traffic") |
    [.code, ($wersje[.release // ""] // "-"), (.pod // "-")] | @tsv' "$REPORT") \
    <(awk 'NR>1 {print $2 "\t" $3 "\t" $4}' "$etap.tsv")
done
```

## Krótkie wycinki CLI i sond

Wszystkie TSV używają tego samego separatora i końca wiersza. Dane pochodzą z `deployed`, `kube`, `startup`, `probeReads`, `livenessKills`, `http` i odpowiadających im plików `student-trial/stdout/`. Indeks źródłowych wycinków `stdout/index.json`: SHA-256 `262a356387efad91bf428329f92c92e4cafae7b4b001626865cad1db12a57015`.

| Odczyt | Format i pochodzenie |
|---|---|
| `cat backend.tsv` / `cat frontend.tsv` | Dwie kolumny `pole`, `wartość`, bez nagłówka. `rollout.status` to ostatni wiersz `backend-start/08-rollout-status.stdout` lub `frontend-a/10-rollout-status.stdout`. `spec.digest` pochodzi z obrazu w Deployment, `cri.digest` z uruchomionego kontenera. Gotowość poda i endpointu dotyczy tego samego aliasu. Dwa końcowe pola frontendu zawierają kod HTTP, spację i SHA: `01-revision-200.body`, `02-api-200.body` z etapu `frontend-a`. |
| `cat proxy.tsv` | Dwie kolumny `pole`, `wartość`, bez nagłówka. Końcówka ścieżki bez namespace, kod i czas żądania w ms; `body.component` i `body.git_sha` z `backend-proxy/01-proxy-200.body`. |
| `cat startup.tsv` | Nagłówek `approx_utc`, `pod`, `started`, `Ready`, `RST`. Pierwszy odczyt zimny, uruchomiony i gotowy; dwa ostatnie przypadły na tę samą obserwację. |
| `cat readiness.tsv` / `cat liveness.tsv` | Nagłówek `approx_utc`, `pod`, `Ready`, `epReady`, `RST`, `readyz`, `healthz`; tylko readiness ma jeszcze `api`. Pierwszy stan i każda zmiana trójki: warunek Ready poda, liczba gotowych endpointów dla jego UID, `restartCount`. Osobne wiersze: odczyty obu sond w podzie; `api` to kod `GET /api/version` przez Nginx. `-` = brak wartości w tym odczycie, nie zero. Pod i EndpointSlice są czytane kolejno. |
| `cat killing.tsv` | Nagłówek `read_utc`, `pod`, `reason`, `message`. Powód i komunikat zdarzenia dla tego UID z `liveness/06-killing-events.stdout`. Czas oznacza **odczyt** zdarzenia, nie moment zabicia kontenera. |
| `cat rollback.tsv` | Bez nagłówka. Dwa rekordy `deployed` z etapu `rollback`: komponent, digest i alias poda; następnie rekordy HTTP tego etapu dla `revision`, `api` i `proxy`: trasa, kod i pełny SHA potwierdzonego wydania. |

`approx_utc` i `read_utc` mają postać `HH:MM:SS.sssZ`, z tego samego dnia i tą samą metodą co `utc`. W [metrykach kadrów](../screenshots/evidence.json) `source.argv` dla `*-bash` wskazuje rzeczywiste polecenie Basha, a `source.stdoutSha256` identyfikuje jego stdout. Czas w stopce PNG dotyczy późniejszego wykonania tego polecenia. Trzy kadry `gh` czytają [publiczną historię GitHuba](../screenshots/README.md#zadania-na-puli-tdo-arc--4-grudnia-2026-utc): metadane jednego joba i wiersze `get pods` z dwóch logów. Same wiersze `get pods` nie rozstrzygają, gdzie przechowywano sekret.
