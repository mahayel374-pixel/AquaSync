package com.aquasync.entity;

public enum AffectedZone {
    SINGLE_HOUSE(10),
    RESIDENTIAL_STREET(50),
    MARKET_ROAD(100),
    CRITICAL_FACILITY(200);

    private final int baselinePeople;

    AffectedZone(int baselinePeople) {
        this.baselinePeople = baselinePeople;
    }

    public int getBaselinePeople() {
        return baselinePeople;
    }
}