

def seed_sections(db: Session):
    for section_data in DEFAULT_SECTIONS:
        existing_section = db.query(Section).filter_by(name=section_data["name"]).first()
        if existing_section:
            continue
        section = Section(**section_data)
        db.add(section)
    db.commit()

def run_seeds(db: Session):
    seed_sections(db)