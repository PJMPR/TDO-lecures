# Jak czytać kadry w rozwiązaniach

W każdym z 20 zadań podpowiedź i rozwiązanie otwierają się niezależnie. Schemat objaśnia mechanizm, a podpis zdjęcia wskazuje konkretną próbę. Kliknij zdjęcie, żeby powiększyć terminal lub interfejs. Ten sam obraz jest dostępny w podglądzie i po rozpakowaniu ZIP-a.

| Zadania | Co porównać |
|---|---|
| 1–4 · Budowanie | SHA commita i dwa digesty w logu `gh run view`. Ta sama rewizja może być budowana przez różnych wykonawców. Log pushu sam nie sprawdza anonimowego pobrania warstw. |
| 5–8 · ARC | `runs-on` w pliku workflow, `runner_name` w odpowiedzi API GitHuba i pod w Kubernetes. Limit dwóch runnerów dotyczy całej puli. |
| 9–12 · Wdrożenie ręczne | Odczyty kubectl z VPS-ów i odpowiedzi obu usług przez jeden kubectl proxy. |
| 13–16 · Zmiana wydania | Dwie wersje na tym samym tunelu, liczby odpowiedzi obu strategii oraz powrót obrazów i SHA do A. |
| 17–20 · CI | Log odczytu podów, osobne kroki logowania OIDC i wdrożenia oraz SHA strony i backendu dostępnego przez Nginx. |

## Powtórzenie pomiaru bez klastra

Pobierz [vps-rolling.tsv](../../lectures/arc-k3s/pomiary/vps-rolling.tsv) i [vps-recreate.tsv](../../lectures/arc-k3s/pomiary/vps-recreate.tsv). Każdy wiersz po nagłówku pochodzi z jednego żądania curl: czas UTC, kod HTTP, SHA oraz nazwa poda demonstracyjnego. Do zliczenia kodów wykonaj:

```bash
for plik in vps-rolling.tsv vps-recreate.tsv; do
  echo "$plik"
  awk 'NR > 1 {n[$2]++} END {for (kod in n) print kod, n[kod]}' "$plik" | sort
done
```

RollingUpdate: 35 × 200. Recreate: 15 × 200 i 24 × 502. Własną serię wykonaj poleceniami z [zadań 13–15](index.html#zadanie-13). [Zmiana obrazu i odpowiedzi watch](../../lectures/arc-k3s/index.html#49) pochodzą z tego samego klastra pracowni.

W zadaniu 16 jest osobny kadr przeglądarki po przywróceniu A. [Metryki zdjęć](../../lectures/arc-k3s/screenshots/evidence.json) wiążą opublikowane PNG z ich źródłami.
