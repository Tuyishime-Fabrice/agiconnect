-- Forest and Terracotta palette: move the six seeded pillars off the old blue, purple and amber colours.
-- Only rows still on their original seeded colour change, so a colour an admin has chosen is kept.
UPDATE "pillar" SET "colour" = '#1E7F5C' WHERE "slug" = 'finance-banking' AND "colour" = '#0B6E4F';
UPDATE "pillar" SET "colour" = '#0F2E25' WHERE "slug" = 'data-science-ai' AND "colour" = '#1D4ED8';
UPDATE "pillar" SET "colour" = '#B0452A' WHERE "slug" = 'entrepreneurship-innovation' AND "colour" = '#B45309';
UPDATE "pillar" SET "colour" = '#4A5F57' WHERE "slug" = 'leadership-professional-excellence' AND "colour" = '#7C3AED';
UPDATE "pillar" SET "colour" = '#155A42' WHERE "slug" = 'opportunities' AND "colour" = '#0F766E';
UPDATE "pillar" SET "colour" = '#8A3520' WHERE "slug" = 'knowledge-research' AND "colour" = '#475569';
