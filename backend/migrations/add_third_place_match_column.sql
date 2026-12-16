-- Add has_third_place_match column to competitions table
-- Enables a 3rd place match between semifinal losers in knockout tournaments
-- Default false preserves existing single-elimination behavior

ALTER TABLE competitions
  ADD COLUMN IF NOT EXISTS has_third_place_match BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_comp_third_place ON competitions(has_third_place_match);

-- Add is_third_place column to matches table to tag 3rd place matches
ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS is_third_place BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_matches_third_place ON matches(is_third_place);

-- Comment for documentation
COMMENT ON COLUMN competitions.has_third_place_match IS
  'When true, knockout tournaments generate a 3rd place match between semifinal losers before the final.';

COMMENT ON COLUMN matches.is_third_place IS
  'When true, this match is the 3rd place match in a knockout tournament.';