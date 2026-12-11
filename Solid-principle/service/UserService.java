public class UserService {

    private UserValidator validator;
    private UserRepository repository;
    private EmailService emailService;

    public UserService(
        UserValidator validator,
        UserRepository repository,
        EmailService emailService) {

        this.validator = validator;
        this.repository = repository;
        this.emailService = emailService;
    }

    public void registerUser(User user) {

        validator.validate(user);

        User savedUser = repository.save(user);

        emailService.sendEmail(savedUser.getEmail());
    }
}