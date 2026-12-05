# Nowe kadry z pracowni: Ansible → K3s → ARC → wydanie

W [wykładzie](../index.html) są tylko kadry z nowej sesji na devops3, devops4 i devops5 oraz odpowiadające im widoki GitHuba. Wyjątkiem środowiskowym jest jawnie podpisany test **lokalnego kontenera Docker** przed porównaniem jego adresu z usługą w K3s. Konto `prowadzacy` i dwa tymczasowe stanowiska demonstracyjne chronią tożsamość uczestników.

- [Runnery zarejestrowane przez Ansible](vps-systemd-idle.png) · [Runner name w logu joba](vps-systemd-job.png) · [trzy usługi zatrzymane przed wyrejestrowaniem](vps-systemd-offline.png).
- [Filtr namespace w Headlamp](vps-headlamp-filter.png) · [kontroler ARC](vps-helm-controller.png) · [scale set](vps-helm-runners.png) · [listener](vps-arc-listener.png).
- [Siedem etapów na slajdach](../index.html#21): brak poda, nowy run, Pending 0/2, Running 2/2, działający job, zakończony job, Terminating. [GitHub Actions: ten przebieg](https://github.com/shihan-project/tdo-arc-k3s-demo/actions/runs/47419010872).
- [Dwie repliki podczas RollingUpdate](vps-rolling-two-pods.png) · [przerwa w Recreate widziana przez przeglądarkę](vps-recreate-outage.png). [Dane RollingUpdate](../pomiary/vps-rolling.tsv) · [Recreate](../pomiary/vps-recreate.tsv) · [delete pod](../pomiary/vps-delete.tsv).
- [Odczyt podów po zalogowaniu sekretem](vps-read-log.png) · [tożsamość OIDC i RBAC](vps-oidc-login-detal.png) · [dwa zakończone rollouty](vps-deploy-log.png).

[Metryki](evidence.json) wiążą PNG z czasem i źródłem. Dla strumienia terminala zachowano rzeczywiste sąsiednie próbki. Czerwone prostokąty na UI naniesiono na wycinki natywnych ekranów; suma oryginalnego wycinka i współrzędne wyróżnień pozwalają odróżnić oznaczenie od treści interfejsu. Jednoczesne widoki GitHuba i Headlamp odświeżają się niezależnie.
