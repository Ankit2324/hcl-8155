public class UserValidator {

    public void validate(User user) {

        if (user.getName() == null ||
            user.getName().isBlank()) {
            throw new IllegalArgumentException("Name required");
        }

        if (user.getEmail() == null ||
            !user.getEmail().contains("@")) {
            throw new IllegalArgumentException("Invalid email");
        }

        System.out.println("User validated successfully");
    }
}