import os
import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv

load_dotenv()

def get_connection():
    """Connect using DATABASE_URL if set, otherwise the local PG_* settings."""
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        return psycopg.connect(
            database_url,
            row_factory=dict_row,
        )
    return psycopg.connect(
        host=os.getenv("PG_HOST", "localhost"),
        port=os.getenv("PG_PORT", "5432"),
        dbname=os.getenv("PG_DBNAME", "prototype"),
        user=os.getenv("PG_USER", "postgres"),
        password=os.getenv("PG_PASSWORD", ""),
        row_factory=dict_row,
    )

def get_all_species(conn, limit=100, offset=0):
    """Return species, one page at a time."""
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM species ORDER BY species_id LIMIT %s OFFSET %s;", (limit, offset))
        return cur.fetchall()

def get_species_by_id(conn, species_id):
    """Return a single row from the species table by species_id (one row or None if it doesn't exist)."""
    with conn.cursor() as cur:
        cur.execute(
            "SELECT * FROM species WHERE species_id = %s;",
              (species_id,),
              )
        return cur.fetchone()

def get_all_pathogens(conn, limit=100, offset=0):
    """Return pathogens, one page at a time."""
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM pathogen ORDER BY pathogen_id LIMIT %s OFFSET %s;", (limit, offset))
        return cur.fetchall()

def get_pathogen_by_id(conn, pathogen_id):
    """Return a single row from the pathogens table by pathogen_id (one row or None if it doesn't exist)."""
    with conn.cursor() as cur:
        cur.execute(
            "SELECT * FROM pathogen WHERE pathogen_id = %s;",
              (pathogen_id,),
              )
        return cur.fetchone()

def get_all_organisms(
    conn,
    host_status=None,
    species_name=None,
    pathogen_name=None,
    province=None,
    specimen_type=None,
    limit=100,
    offset=0,
):
    """Return one page of organisms joined with species, pathogen, and collection site."""
    query = """
        SELECT 
            o.organism_id,
            s.scientific_name AS species_name,
            s.common_name AS species_common_name,
            s.category AS species_category,
            p.scientific_name AS pathogen_name,
            p.common_name AS pathogen_common_name,
            p.pathogen_type,
            o.site_id,
            cs.site_name,
            cs.province,
            cs.district,
            cs.site_type,
            o.collection_date,
            o.specimen_type,
            o.host_status,
            o.notes
        FROM organism o
        JOIN species s ON o.species_id = s.species_id
        LEFT JOIN pathogen p ON o.pathogen_id = p.pathogen_id
        LEFT JOIN collection_site cs ON o.site_id = cs.site_id
        WHERE 1=1
    """
    params = []

    if host_status:
        query += " AND o.host_status = %s"
        params.append(host_status)

    if species_name:
        query += " AND s.scientific_name = %s"
        params.append(species_name)

    if pathogen_name:
        query += " AND p.scientific_name = %s"
        params.append(pathogen_name)

    if province:
        query += " AND cs.province = %s"
        params.append(province)

    if specimen_type:
        query += " AND o.specimen_type = %s"
        params.append(specimen_type)

    query += " ORDER BY o.organism_id LIMIT %s OFFSET %s;"

    with conn.cursor() as cur:
        cur.execute(query, params + [limit, offset])
        return cur.fetchall()


def get_organism_by_id(conn, organism_id):
    """Return a single organism ID, joined with its species, pathogen, and site information."""
    query = """
        SELECT 
            o.organism_id,
            s.scientific_name AS species_name,
            s.common_name AS species_common_name,
            s.category AS species_category,
            p.scientific_name AS pathogen_name,
            p.common_name AS pathogen_common_name,
            p.pathogen_type,
            o.site_id,
            cs.site_name,
            cs.province,
            cs.district,
            cs.site_type,
            o.collection_date,
            o.specimen_type,
            o.host_status,
            o.notes
        FROM organism o
        JOIN species s ON o.species_id = s.species_id
        LEFT JOIN pathogen p ON o.pathogen_id = p.pathogen_id
        LEFT JOIN collection_site cs ON o.site_id = cs.site_id
        WHERE o.organism_id = %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (organism_id,))
        return cur.fetchone()


_SEQUENCE_SORT_COLUMNS = {
    "sequence_id": "seq.sequence_id",
    "ncbi_accession": "seq.ncbi_accession",
    "sequence_length": "seq.sequence_length",
    "gc_content": "seq.gc_content",
    "retrieved_at": "seq.retrieved_at",
    "pathogen_name": "p.scientific_name",
}


def get_all_sequences(
    conn,
    limit=100,
    offset=0,
    pathogen_name=None,
    species_name=None,
    species_category=None,
    sequence_type=None,
    qc_status=None,
    scale=None,
    min_length=None,
    max_length=None,
    min_gc=None,
    max_gc=None,
    search=None,
    sort_by="sequence_id",
    sort_dir="asc",
):
    """Return sequence summaries joined with pathogen, host species, and latest QC metadata."""
    query = """
        SELECT 
            seq.sequence_id,
            seq.organism_id,
            seq.ncbi_accession,
            seq.sequence_type,
            seq.sequence_length,
            seq.gc_content,
            seq.retrieved_at,
            p.pathogen_id,
            p.scientific_name AS pathogen_name,
            p.common_name AS pathogen_common_name,
            p.pathogen_type,
            sp.species_id,
            sp.scientific_name AS species_name,
            sp.common_name AS species_common_name,
            sp.category AS species_category,
            latest_qc.qc_status,
            latest_qc.coverage AS qc_coverage,
            latest_qc.contamination_flag,
            seq.annotations->>'description' AS description
        FROM sequence seq
        JOIN organism o ON seq.organism_id = o.organism_id
        JOIN species sp ON o.species_id = sp.species_id
        LEFT JOIN pathogen p ON o.pathogen_id = p.pathogen_id
        LEFT JOIN LATERAL (
            SELECT qc_status, coverage, contamination_flag
            FROM qc
            WHERE qc.sequence_id = seq.sequence_id
            ORDER BY qc_id DESC
            LIMIT 1
        ) latest_qc ON TRUE
        WHERE 1=1
    """
    params = []

    if pathogen_name:
        query += " AND p.scientific_name = %s"
        params.append(pathogen_name)

    if species_name:
        query += " AND sp.scientific_name = %s"
        params.append(species_name)

    if species_category:
        query += " AND sp.category = %s"
        params.append(species_category)

    if sequence_type:
        query += " AND seq.sequence_type = %s"
        params.append(sequence_type)

    if qc_status:
        query += " AND latest_qc.qc_status = %s"
        params.append(qc_status)

    if scale == "genome":
        query += " AND seq.sequence_length >= 1000"
    elif scale == "fragment":
        query += " AND seq.sequence_length < 1000"

    if min_length is not None:
        query += " AND seq.sequence_length >= %s"
        params.append(min_length)

    if max_length is not None:
        query += " AND seq.sequence_length <= %s"
        params.append(max_length)

    if min_gc is not None:
        query += " AND seq.gc_content >= %s"
        params.append(min_gc)

    if max_gc is not None:
        query += " AND seq.gc_content <= %s"
        params.append(max_gc)

    if search:
        pattern = f"%{search}%"
        query += """
            AND (
                seq.ncbi_accession ILIKE %s
                OR COALESCE(seq.annotations->>'description', '') ILIKE %s
                OR COALESCE(p.scientific_name, '') ILIKE %s
                OR COALESCE(p.common_name, '') ILIKE %s
                OR COALESCE(sp.scientific_name, '') ILIKE %s
                OR COALESCE(sp.common_name, '') ILIKE %s
            )
        """
        params.extend([pattern, pattern, pattern, pattern, pattern, pattern])

    sort_col = _SEQUENCE_SORT_COLUMNS.get(sort_by or "sequence_id", "seq.sequence_id")
    direction = "DESC" if (sort_dir or "").lower() == "desc" else "ASC"
    query += f" ORDER BY {sort_col} {direction}, seq.sequence_id ASC LIMIT %s OFFSET %s;"

    with conn.cursor() as cur:
        cur.execute(query, params + [limit, offset])
        return cur.fetchall()


def get_sequence_by_id(conn, sequence_id):
    """Return full detail for a single sequence plus raw sequence, annotations, and joined context."""
    query = """
        SELECT
            seq.*,
            p.pathogen_id,
            p.scientific_name AS pathogen_name,
            p.common_name AS pathogen_common_name,
            p.pathogen_type,
            sp.species_id,
            sp.scientific_name AS species_name,
            sp.common_name AS species_common_name,
            sp.category AS species_category,
            latest_qc.qc_status,
            latest_qc.coverage AS qc_coverage,
            latest_qc.contamination_flag,
            latest_qc.qc_notes
        FROM sequence seq
        JOIN organism o ON seq.organism_id = o.organism_id
        JOIN species sp ON o.species_id = sp.species_id
        LEFT JOIN pathogen p ON o.pathogen_id = p.pathogen_id
        LEFT JOIN LATERAL (
            SELECT qc_status, coverage, contamination_flag, qc_notes
            FROM qc
            WHERE qc.sequence_id = seq.sequence_id
            ORDER BY qc_id DESC
            LIMIT 1
        ) latest_qc ON TRUE
        WHERE seq.sequence_id = %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (sequence_id,))
        return cur.fetchone()


def get_all_collection_sites(conn, limit=100, offset=0):
    """Return every site, one page at a time."""
    query = """
        SELECT 
        site_id,
        site_name,
        province,
        district,
        latitude,
        longitude,
        site_type
        FROM collection_site
        ORDER BY site_id
        LIMIT %s OFFSET %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (limit, offset))
        return cur.fetchall()


def get_collection_site_by_id(conn, site_id):
    """Return a single row from the collection_site table by site_id (one row or None if it doesn't exist)."""
    query = """
        SELECT *
        FROM collection_site
        WHERE site_id = %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (site_id,))
        return cur.fetchone()


def get_all_qc_metrics(conn, limit=100, offset=0):
    """Return every row in the qc table in the database."""
    query = """
        SELECT *
        FROM qc
        ORDER BY qc_id
        LIMIT %s OFFSET %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (limit, offset))
        return cur.fetchall()


def get_qc_metrics_by_id(conn, qc_id):
    """Return a single row from the qc table by qc_id (one row or None if it doesn't exist)."""
    query = """
        SELECT *
        FROM qc
        WHERE qc_id = %s;
    """
    with conn.cursor() as cur:
        cur.execute(query, (qc_id,))
        return cur.fetchone()


def get_database_stats(conn):
    """Return aggregated counts and summary metrics for the explorer dashboard."""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                (SELECT COUNT(*) FROM species) AS species,
                (SELECT COUNT(*) FROM pathogen) AS pathogens,
                (SELECT COUNT(*) FROM organism) AS organisms,
                (SELECT COUNT(*) FROM sequence) AS sequences,
                (SELECT COUNT(*) FROM collection_site) AS collection_sites,
                (SELECT COUNT(*) FROM qc) AS qc;
            """
        )
        counts = cur.fetchone()

        cur.execute(
            """
            SELECT
                p.scientific_name AS pathogen_name,
                p.common_name,
                COUNT(seq.sequence_id) AS count,
                COUNT(seq.sequence_id) FILTER (WHERE seq.sequence_length >= 1000) AS genome_count,
                COUNT(seq.sequence_id) FILTER (WHERE seq.sequence_length < 1000) AS fragment_count,
                MIN(seq.gc_content) AS min_gc,
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY seq.gc_content) AS median_gc,
                MAX(seq.gc_content) AS max_gc,
                MIN(seq.sequence_length) AS min_length,
                MAX(seq.sequence_length) AS max_length
            FROM pathogen p
            LEFT JOIN organism o ON o.pathogen_id = p.pathogen_id
            LEFT JOIN sequence seq ON seq.organism_id = o.organism_id
            GROUP BY p.pathogen_id, p.scientific_name, p.common_name
            ORDER BY count DESC, p.scientific_name ASC;
            """
        )
        sequences_by_pathogen = cur.fetchall()

        cur.execute(
            """
            SELECT
                COALESCE(host_status, 'unknown') AS host_status,
                COUNT(*) AS count
            FROM organism
            GROUP BY COALESCE(host_status, 'unknown')
            ORDER BY count DESC;
            """
        )
        organisms_by_status = cur.fetchall()

        cur.execute(
            """
            SELECT
                COALESCE(qc_status, 'pending') AS qc_status,
                COUNT(*) AS count
            FROM qc
            GROUP BY COALESCE(qc_status, 'pending')
            ORDER BY count DESC;
            """
        )
        qc_by_status = cur.fetchall()

    return {
        "counts": counts,
        "sequences_by_pathogen": sequences_by_pathogen,
        "organisms_by_status": organisms_by_status,
        "qc_by_status": qc_by_status,
    }
