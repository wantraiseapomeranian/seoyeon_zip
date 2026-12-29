-- dHash of each X photo's centred 3:4 and 4:5 crops, the ratios Instagram copies are cut to. The Instagram review
-- compares them to suggest possible copies; the feed never reads them. NULL: not computed yet.
ALTER TABLE x_fingerprints ADD COLUMN crop_3_4 TEXT;
ALTER TABLE x_fingerprints ADD COLUMN crop_4_5 TEXT;
