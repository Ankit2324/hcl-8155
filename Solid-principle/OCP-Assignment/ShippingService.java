public class ShippingService {

    public double getShippingCost(ShippingCost shipping) {

        return shipping.calculateCost();
    }
}