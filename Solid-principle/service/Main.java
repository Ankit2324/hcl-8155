public class Main {

    public static void main(String[] args) {

        UserValidator validator = new UserValidator();
        UserRepository repository = new UserRepository();
        EmailService emailService = new EmailService();

        UserService service = new UserService(
            validator,
            repository,
            emailService
        );

        User user = new User(
            "Ankit",
            "ankit@gmail.com"
        );

        service.registerUser(user);
    }
}