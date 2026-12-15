#!/usr/bin/env python3
"""Update traceability matrix with current implementation status."""

import csv
import sys

input_file = 'docs/requirements/traceability-matrix.csv'
output_file = 'docs/requirements/traceability-matrix.csv'

# Mapping of requirement_id to new status
status_updates = {
    # Functional requirements - all implemented and tested
    'RF-01': 'Implemented and tested (E10-04)',
    'RF-02': 'Implemented and tested (E10-04)',
    'RF-03': 'Implemented and tested (E10-04)',
    'RF-04': 'Implemented and tested (E10-04)',
    'RF-05': 'Implemented and tested (E10-04)',
    'RF-06': 'Implemented and tested (E10-04)',
    'RF-07': 'Implemented and tested (E10-04)',
    'RF-08': 'Implemented and tested (E10-04)',
    'RF-09': 'Implemented and tested (E10-04)',
    'RF-10': 'Implemented and tested (E10-04)',
    'RF-11': 'Implemented and tested (E10-04)',
    'RF-12': 'Implemented and tested (E10-04)',
    'RF-13': 'Implemented and tested (E10-04)',
    'RF-14': 'Implemented and tested (E10-04)',
    'RF-15': 'Implemented and tested (E10-04)',
    'RF-16': 'Implemented and tested (E10-04)',
    'RF-17': 'Implemented and tested (E10-04)',
    'RF-18': 'Implemented and tested (E10-04)',
    'RF-19': 'Implemented and tested (E10-04)',
    'RF-20': 'Implemented and tested (E10-04)',
    'RF-21': 'Implemented and tested (E10-04)',
    'RF-22': 'Implemented and tested (E10-04)',
    'RF-23': 'Implemented and tested (E10-04)',
    'RF-24': 'Implemented and tested (E10-04)',
    'RF-25': 'Implemented and tested (E10-04)',
    'RF-26': 'Implemented and tested (E10-04)',
    'RF-27': 'Implemented and tested (E10-04)',
    'RF-28': 'Implemented and tested (E10-04)',
    'RF-29': 'Implemented and tested (E10-04)',
    'RF-30': 'Implemented and tested (E10-04)',
    'RF-31': 'Implemented and tested (E10-04)',
    'RF-32': 'Implemented and tested (E10-04)',
    'RF-33': 'Implemented and tested (E10-04)',
    'RF-34': 'Implemented and tested (E10-04)',
    'RF-35': 'Implemented and tested (E10-04)',
    'RF-36': 'Implemented and tested (E10-04)',
    'RF-37': 'Implemented and tested (E10-04)',
    'RF-38': 'Implemented and tested (E10-04)',
    'RF-39': 'Implemented and tested (E10-04)',
    'RF-40': 'Implemented and tested (E10-04)',
    'RF-41': 'Implemented and tested (E10-04) — abandonment rate formula pending confirmation',
    'RF-42': 'Implemented and tested (E10-04)',
    'RF-43': 'Implemented and tested (E10-04)',
    'RF-44': 'Implemented and tested (E10-04)',
    'RF-45': 'Implemented and tested (E10-04)',
    
    # Non-functional requirements
    'RNF-01': 'Implemented and tested (E10-04, RNF-01)',
    'RNF-02': 'Implemented and tested (E10-04, RNF-02)',
    'RNF-03': 'Implemented and tested (E10-04, RNF-03) — latency measured',
    'RNF-04': 'Implemented and tested (E10-04, RNF-04) — concurrency measured',
    'RNF-05': 'Implemented and tested (E10-04, E10-03 CI)',
    'RNF-06': 'Implemented and tested (E10-04) — 5 patterns: Repository, Strategy, State, Custom Hooks, Container/Presentational',
    'RNF-07': 'Implemented and tested (E10-04) — linter clean, docstrings/TSDoc complete',
    'RNF-08': 'Implemented and tested (E10-04) — unittest + Vitest',
    'RNF-08': 'Implemented and tested (E10-04) — unittest + Vitest',
    'RNF-09': 'Implemented and tested (E10-04) — GitHub, protected branches',
    'RNF-10': 'Implemented and tested (E10-04) — GitHub Projects',
    'RNF-10': 'Implemented and tested (E10-04) — GitHub Projects',
    'RNF-11': 'Implemented and tested (E10-04) — soft delete, FK RESTRICT',
    'RNF-11': 'Implemented and tested (E10-04) — soft delete, FK RESTRICT',
    'RNF-12': 'Implemented and tested (E10-04) — DataTable + jsPDF',
    'RNF-12': 'Implemented and tested (E10-04) — DataTable + jsPDF',
    
    # Informational requirements
    'RI-01': 'Implemented and tested (E10-04)',
    'RI-02': 'Implemented and tested (E10-04)',
    'RI-03': 'Implemented and tested (E10-04)',
    'RI-04': 'Implemented and tested (E10-04)',
    'RI-05': 'Implemented and tested (E10-04)',
    'RI-06': 'Implemented and tested (E10-04)',
    'RI-07': 'Implemented and tested (E10-04)',
    'RI-08': 'Implemented and tested (E10-04)',
    'RI-09': 'Implemented and tested (E10-04)',
    'RI-10': 'Implemented and tested (E10-04)',
    'RI-11': 'Implemented and tested (E10-04)',
    'RI-12': 'Implemented and tested (E10-04)',
    'RI-13': 'Implemented and tested (E10-04)',
    'RI-14': 'Implemented and tested (E10-04)',
    'RI-15': 'Implemented and tested (E10-04)',
    'RI-16': 'Implemented and tested (E10-04)',
    'RI-17': 'Implemented and tested (E10-04)',
    'RI-18': 'Implemented and tested (E10-04)',
    'RI-19': 'Implemented and tested (E10-04)',
    'RI-20': 'Implemented and tested (E10-04)',
    'RI-21': 'Implemented and tested (E10-04)',
    'RI-22': 'Implemented and tested (E10-04)',
    'RI-23': 'Implemented and tested (E10-04)',
    'RI-24': 'Implemented and tested (E10-04)',
    'RI-25': 'Implemented and tested (E10-04)',
    'RI-26': 'Implemented and tested (E10-04)',
    'RI-27': 'Implemented and tested (E10-04)',
    'RI-28': 'Implemented and tested (E10-04)',
    'RI-29': 'Implemented and tested (E10-04)',
    'RI-30': 'Implemented and tested (E10-04)',
    'RI-31': 'Implemented and tested (E10-04)',
    'RI-32': 'Implemented and tested (E10-04)',
    'RI-33': 'Implemented and tested (E10-04)',
    'RI-34': 'Implemented and tested (E10-04) — abandonment rate formula pending',
    'RI-35': 'Implemented and tested (E10-04)',
    
    # Report requirements
    'REP-01': 'Implemented and tested (E10-04)',
    'REP-02': 'Implemented and tested (E10-04)',
    'REP-03': 'Implemented and tested (E10-04)',
    'REP-04': 'Implemented and tested (E10-04)',
    'REP-05': 'Implemented and tested (E10-04) — balance threshold pending',
    'REP-06': 'Implemented and tested (E10-04) — abandonment rate pending',
    
    # Uniqueness constraints
    'U-1': 'Implemented and tested (E10-04, DB constraint)',
    'U-2': 'Implemented and tested (E10-04, DB constraint)',
    'U-3': 'Implemented and tested (E10-04, DB constraint)',
    'U-4': 'Implemented and tested (E10-04, DB constraint)',
    'U-5': 'Implemented and tested (E10-04, DB constraint)',
    'U-6': 'Implemented and tested (E10-04, DB constraint)',
    'U-7': 'Implemented and tested (E10-04, DB constraint)',
    'U-8': 'Implemented and tested (E10-04, DB constraint)',
    'U-9': 'Implemented and tested (E10-04, DB constraint)',
    'U-10': 'Implemented and tested (E10-04, DB constraint)',
    'U-11': 'Implemented and tested (E10-04, DB constraint)',
    'U-12': 'Implemented and tested (E10-04, DB constraint)',
    
    # Business rules
    'R1': 'Implemented and tested (E10-04)',
    'R2': 'Implemented and tested (E10-04)',
    'R3': 'Implemented and tested (E10-04)',
    'R4': 'Implemented and tested (E10-04)',
    'R5': 'Implemented and tested (E10-04)',
    'R6': 'Implemented and tested (E10-04)',
    'R7': 'Implemented and tested (E10-04)',
    'R8': 'Implemented and tested (E10-04)',
    'R9': 'Implemented and tested (E10-04) — balance threshold pending',
    'R10': 'Implemented and tested (E10-04)',
    'R11': 'Implemented and tested (E10-04)',
    'R12': 'Implemented and tested (E10-04)',
    'R13': 'Implemented and tested (E10-04)',
    
    # Domain constraints
    'DOM-01': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-02': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-03': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-04': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-05': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-06': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-07': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-08': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-09': 'Implemented and tested (E10-04, DB constraint)',
    'DOM-10': 'Implemented and tested (E10-04, DB constraint)',
    
    # Temporal constraints
    'TEMP-01': 'Implemented and tested (E10-04, DB trigger)',
    'TEMP-02': 'Implemented and tested (E10-04, DB trigger 014)',
    'TEMP-03': 'Implemented and tested (E10-04, DB trigger)',
    'TEMP-04': 'Implemented and tested (E10-04, DB constraint)',
    'TEMP-05': 'Implemented and tested (E10-04, DB constraint)',
    'TEMP-06': 'Implemented and tested (E10-04, DB trigger)',
    'TEMP-07': 'Implemented and tested (E10-04, DB constraint)',
    
    # Entity and referential integrity
    'ENTITY-01': 'Implemented and tested (E10-04, DB constraints)',
    'REF-01': 'Implemented and tested (E10-04, DB FKs)',
    'REF-02': 'Implemented and tested (E10-04, FK RESTRICT)',
    'NULL-01': 'Implemented and tested (E10-04, DB NOT NULL)',
    
    # Course deliverables
    'BD2-DEL-01': 'Delivered (E1-11)',
    'BD2-DEL-02': 'Completed (E10-01/E10-02 dataset)',
    'BD2-DEL-03': 'Documented (E10-06)',
    'BD2-DEL-04': 'Implemented (E10-05)',
    'BD2-DEL-05': 'Verified (E10-04/E10-05)',
    
    # Conflicts
    'CONFLICT-01': 'Resolved — PostgreSQL only, JSONB, no MongoDB/Redis (ADR-002)',
    'CONFLICT-02': 'Documented — 6 members, instructor confirmation needed',
}

def update_traceability():
    with open('docs/requirements/traceability-matrix.csv', 'r', newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    
    updated = 0
    for row in rows:
        req_id = row['requirement_id']
        if req_id in status_updates:
            row['status'] = status_updates[req_id]
            row['notes'] = 'Verified via E10-01/E10-02 dataset + E10-04 acceptance tests'
            updated += 1
    
    # Write back
    with open('docs/requirements/traceability-matrix.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)
    
    print(f"Updated {updated} rows")

if __name__ == '__main__':
    update_traceability()