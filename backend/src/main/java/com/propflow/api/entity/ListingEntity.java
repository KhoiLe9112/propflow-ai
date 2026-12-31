package com.propflow.api.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "listings")
public class ListingEntity {

    @Id
    @Column(name = "id", length = 64, nullable = false)
    private String id;

    @Column(name = "title", length = 180, nullable = false)
    private String title;

    @Column(name = "address", length = 200, nullable = false)
    private String address;

    @Column(name = "city", length = 80, nullable = false)
    private String city;

    @Column(name = "state", length = 2, nullable = false, columnDefinition = "CHAR(2)")
    private String state;

    @Column(name = "zip_code", length = 5, nullable = false, columnDefinition = "CHAR(5)")
    private String zipCode;

    @Column(name = "price", precision = 12, scale = 2, nullable = false)
    private BigDecimal price;

    @Column(name = "beds", nullable = false)
    private int beds;

    @Column(name = "baths", precision = 4, scale = 1, nullable = false)
    private BigDecimal baths;

    @Column(name = "sqft", nullable = false)
    private int sqft;

    @Column(name = "lot_size_sqft")
    private Integer lotSizeSqft;

    @Column(name = "year_built", nullable = false)
    private int yearBuilt;

    @Enumerated(EnumType.STRING)
    @Column(name = "property_type", length = 24, nullable = false)
    private PropertyType propertyType;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 24, nullable = false)
    private ListingStatus status;

    @Column(name = "hoa_fee_monthly", precision = 10, scale = 2, nullable = false)
    private BigDecimal hoaFeeMonthly;

    @Column(name = "annual_property_tax", precision = 10, scale = 2, nullable = false)
    private BigDecimal annualPropertyTax;

    @Column(name = "annual_insurance_estimate", precision = 10, scale = 2, nullable = false)
    private BigDecimal annualInsuranceEstimate;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "amenities", nullable = false, columnDefinition = "jsonb")
    private List<String> amenities = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "images", nullable = false, columnDefinition = "jsonb")
    private List<String> images = new ArrayList<>();

    @Column(name = "lat", nullable = false)
    private double lat;

    @Column(name = "lng", nullable = false)
    private double lng;

    @Column(name = "map_x_percent", nullable = false)
    private double mapXPercent;

    @Column(name = "map_y_percent", nullable = false)
    private double mapYPercent;

    @Column(name = "agent_name", length = 100, nullable = false)
    private String agentName;

    @Column(name = "agent_title", length = 120, nullable = false)
    private String agentTitle;

    @Column(name = "agent_email", length = 160, nullable = false)
    private String agentEmail;

    @Column(name = "agent_phone", length = 40, nullable = false)
    private String agentPhone;

    @Column(name = "listed_at", nullable = false)
    private Instant listedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) this.createdAt = now;
        if (this.updatedAt == null) this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getZipCode() { return zipCode; }
    public void setZipCode(String zipCode) { this.zipCode = zipCode; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public int getBeds() { return beds; }
    public void setBeds(int beds) { this.beds = beds; }

    public BigDecimal getBaths() { return baths; }
    public void setBaths(BigDecimal baths) { this.baths = baths; }

    public int getSqft() { return sqft; }
    public void setSqft(int sqft) { this.sqft = sqft; }

    public Integer getLotSizeSqft() { return lotSizeSqft; }
    public void setLotSizeSqft(Integer lotSizeSqft) { this.lotSizeSqft = lotSizeSqft; }

    public int getYearBuilt() { return yearBuilt; }
    public void setYearBuilt(int yearBuilt) { this.yearBuilt = yearBuilt; }

    public PropertyType getPropertyType() { return propertyType; }
    public void setPropertyType(PropertyType propertyType) { this.propertyType = propertyType; }

    public ListingStatus getStatus() { return status; }
    public void setStatus(ListingStatus status) { this.status = status; }

    public BigDecimal getHoaFeeMonthly() { return hoaFeeMonthly; }
    public void setHoaFeeMonthly(BigDecimal hoaFeeMonthly) { this.hoaFeeMonthly = hoaFeeMonthly; }

    public BigDecimal getAnnualPropertyTax() { return annualPropertyTax; }
    public void setAnnualPropertyTax(BigDecimal annualPropertyTax) { this.annualPropertyTax = annualPropertyTax; }

    public BigDecimal getAnnualInsuranceEstimate() { return annualInsuranceEstimate; }
    public void setAnnualInsuranceEstimate(BigDecimal annualInsuranceEstimate) { this.annualInsuranceEstimate = annualInsuranceEstimate; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public List<String> getAmenities() { return amenities; }
    public void setAmenities(List<String> amenities) { this.amenities = amenities; }

    public List<String> getImages() { return images; }
    public void setImages(List<String> images) { this.images = images; }

    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }

    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }

    public double getMapXPercent() { return mapXPercent; }
    public void setMapXPercent(double mapXPercent) { this.mapXPercent = mapXPercent; }

    public double getMapYPercent() { return mapYPercent; }
    public void setMapYPercent(double mapYPercent) { this.mapYPercent = mapYPercent; }

    public String getAgentName() { return agentName; }
    public void setAgentName(String agentName) { this.agentName = agentName; }

    public String getAgentTitle() { return agentTitle; }
    public void setAgentTitle(String agentTitle) { this.agentTitle = agentTitle; }

    public String getAgentEmail() { return agentEmail; }
    public void setAgentEmail(String agentEmail) { this.agentEmail = agentEmail; }

    public String getAgentPhone() { return agentPhone; }
    public void setAgentPhone(String agentPhone) { this.agentPhone = agentPhone; }

    public Instant getListedAt() { return listedAt; }
    public void setListedAt(Instant listedAt) { this.listedAt = listedAt; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
