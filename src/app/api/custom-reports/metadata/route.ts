import { NextResponse } from 'next/server';
import { REPORT_SOURCES } from '@/lib/report-designer-metadata';

export async function GET() {
    const sources = Object.values(REPORT_SOURCES).map((src) => ({
        key: src.key,
        label: src.label,
        description: src.description,
        columns: src.columns.map((c) => ({
            key: c.key,
            label: c.label,
            type: c.type
        }))
    }));

    return NextResponse.json({ success: true, data: sources });
}
