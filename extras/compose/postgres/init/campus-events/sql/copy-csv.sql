SET search_path TO campus_events;

COPY veranstaltung FROM '/init/campus-events/csv/veranstaltung.csv' (FORMAT csv, DELIMITER ';', HEADER true);
COPY titel FROM '/init/campus-events/csv/titel.csv' (FORMAT csv, DELIMITER ';', HEADER true);
COPY abbildung FROM '/init/campus-events/csv/abbildung.csv' (FORMAT csv, DELIMITER ';', HEADER true);
