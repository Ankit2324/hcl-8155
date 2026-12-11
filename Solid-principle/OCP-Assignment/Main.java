public class Main {

    public static void main(String[] args) {

        ShippingService service = new ShippingService();

        // Standard Shipping
        ShippingCost standard = new StandardShipping();

        // Express Shipping
        ShippingCost express = new ExpressShipping();

        // International Shipping
        ShippingCost international = new InternationalShipping();

        // Calculate shipping cost
        System.out.println("Standard Shipping: Rs. "
                + service.getShippingCost(standard));

        System.out.println("Express Shipping: Rs. "
                + service.getShippingCost(express));

        System.out.println("International Shipping: Rs. "
                + service.getShippingCost(international));
    }
}