// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_init.sql';
import m0001 from './0001_append_only_triggers.sql';
import m0002 from './0002_inventory.sql';
import m0003 from './0003_inventory_triggers_fts.sql';
import m0004 from './0004_sales.sql';
import m0005 from './0005_sales_triggers.sql';
import m0006 from './0006_phase4.sql';
import m0007 from './0007_phase4_triggers.sql';
import m0008 from './0008_offers.sql';
import m0009 from './0009_offers_triggers.sql';
import m0010 from './0010_report_indexes.sql';
import m0011 from './0011_sales_rollup.sql';
import m0012 from './0012_anchor_receipts.sql';
import m0013 from './0013_inbox.sql';
import m0014 from './0014_user_secret_kind.sql';
import m0015 from './0015_needs_price_review.sql';
import m0016 from './0016_shop_sync.sql';
import m0017 from './0017_consumer_price.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003,
m0004,
m0005,
m0006,
m0007,
m0008,
m0009,
m0010,
m0011,
m0012,
m0013,
m0014,
m0015,
m0016,
m0017
    }
  }
  