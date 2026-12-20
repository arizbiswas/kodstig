// Tabellerna som SQL-lektionerna övar på. Varje körning får en ny databas med
// de här raderna, så eleven kan aldrig förstöra något. Kolumnnamn utan å, ä och ö
// så att de går lätt att skriva på alla tangentbord.

export const DJUR = `CREATE TABLE djur (id INTEGER PRIMARY KEY, namn TEXT, art TEXT, alder INTEGER, vikt REAL);
INSERT INTO djur VALUES
 (1, 'Sixten', 'katt', 4, 4.5),
 (2, 'Bella', 'hund', 7, 22.0),
 (3, 'Pelle', 'kanin', 2, 1.8),
 (4, 'Luna', 'katt', 1, 3.2),
 (5, 'Max', 'hund', 3, 30.5),
 (6, 'Kurre', 'hamster', 1, 0.1),
 (7, 'Doris', 'hund', 12, 9.0),
 (8, 'Morris', 'katt', 9, 5.1);`;

export const FILMER = `CREATE TABLE filmer (id INTEGER PRIMARY KEY, titel TEXT, utgiven INTEGER, genre TEXT, betyg REAL, minuter INTEGER);
INSERT INTO filmer VALUES
 (1, 'Rymdresan', 2019, 'sci-fi', 7.8, 128),
 (2, 'Skogens hemlighet', 2021, 'äventyr', 6.9, 95),
 (3, 'Kodknäckarna', 2023, 'thriller', 8.4, 112),
 (4, 'Sommar i Ystad', 2018, 'drama', 6.2, 101),
 (5, 'Robotkocken', 2022, 'komedi', 7.1, 88),
 (6, 'Nattåget', 2020, 'thriller', 7.5, 119),
 (7, 'Pixelhjältar', 2024, 'äventyr', 8.1, 97),
 (8, 'Den sista vågen', 2017, 'drama', 8.8, 134),
 (9, 'Skrattfabriken', 2023, 'komedi', 5.9, 84),
 (10, 'Mars tur och retur', 2024, 'sci-fi', 6.6, 141);`;

export const BUTIK = `CREATE TABLE kunder (id INTEGER PRIMARY KEY, namn TEXT, stad TEXT);
INSERT INTO kunder VALUES
 (1, 'Amira', 'Malmö'),
 (2, 'Erik', 'Umeå'),
 (3, 'Sofia', 'Göteborg'),
 (4, 'Jonas', 'Malmö'),
 (5, 'Lina', 'Stockholm');
CREATE TABLE varor (id INTEGER PRIMARY KEY, namn TEXT, kategori TEXT, pris INTEGER, lager INTEGER);
INSERT INTO varor VALUES
 (1, 'Hörlurar', 'teknik', 499, 12),
 (2, 'Laddkabel', 'teknik', 129, 40),
 (3, 'Ryggsäck', 'väskor', 599, 5),
 (4, 'Vattenflaska', 'sport', 149, 0),
 (5, 'Pannlampa', 'sport', 249, 8),
 (6, 'Anteckningsbok', 'skola', 59, 100),
 (7, 'Tangentbord', 'teknik', 899, 3);
CREATE TABLE ordrar (id INTEGER PRIMARY KEY, kund_id INTEGER, vara_id INTEGER, antal INTEGER, datum TEXT);
INSERT INTO ordrar VALUES
 (1, 1, 1, 1, '2026-03-02'),
 (2, 1, 6, 3, '2026-03-02'),
 (3, 2, 5, 1, '2026-03-05'),
 (4, 3, 3, 1, '2026-03-07'),
 (5, 3, 2, 2, '2026-03-07'),
 (6, 4, 7, 1, '2026-03-10'),
 (7, 1, 2, 1, '2026-03-12'),
 (8, 2, 6, 5, '2026-03-15');`;

export const MEDLEMMAR = `CREATE TABLE medlemmar (id INTEGER PRIMARY KEY, namn TEXT, telefon TEXT, lag TEXT);
INSERT INTO medlemmar VALUES
 (1, 'Ali', '070-111', 'Blå'),
 (2, 'Bea', NULL, 'Röd'),
 (3, 'Cleo', '073-222', NULL),
 (4, 'Dani', NULL, NULL),
 (5, 'Eva', '076-333', 'Blå');`;

export const BOCKER = `CREATE TABLE bocker (id INTEGER PRIMARY KEY, titel TEXT NOT NULL, forfattare TEXT, sidor INTEGER, utlanad INTEGER DEFAULT 0);
INSERT INTO bocker VALUES
 (1, 'Mio, min Mio', 'Astrid Lindgren', 180, 0),
 (2, 'Bröderna Lejonhjärta', 'Astrid Lindgren', 240, 1),
 (3, 'Kometen kommer', 'Tove Jansson', 150, 0),
 (4, 'Hitta hem', 'Okänd', 90, 1);`;
