from data_store import cleanup_old_data, migrate_legacy_data
from collectors.tdnet import fetch_tdnet
from collectors.cisa_kev import fetch_cisa_kev
from collectors.ipa import fetch_ipa
from collectors.nco import fetch_nco
from collectors.get_ncsc import main as fetch_ncsc
from collectors.get_nist import fetch_nist
from collectors.get_enisa import fetch_enisa
from collectors.update_epss_cvss import main as update_epss_cvss
from collectors.rss_sources import fetch_rss_sources


def main():
    migrated = migrate_legacy_data()
    print(f"Legacy data files migrated: {migrated}")
    cleanup_old_data()
    fetch_tdnet()
    fetch_cisa_kev()
    fetch_ipa()
    fetch_nco()
    fetch_ncsc()
    fetch_nist()
    fetch_enisa()
    fetch_rss_sources()
    update_epss_cvss()
    cleanup_old_data()


if __name__ == "__main__":
    main()
