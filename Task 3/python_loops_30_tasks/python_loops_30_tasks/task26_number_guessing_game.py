# Task 26: Number Guessing Game
# Store a secret number and allow the user a maximum of 5 attempts.

secret_number = 50
max_attempts = 5
attempts = 0
is_correct = False

while attempts < max_attempts and is_correct == False:
    guess = int(input("Guess the number: "))
    attempts += 1

    if guess < secret_number:
        print("Too Low!")
    elif guess > secret_number:
        print("Too High!")
    else:
        print("Correct!")
        print("You guessed the number in", attempts, "attempts.")
        is_correct = True

if is_correct == False:
    print("Out of attempts! The number was", secret_number)
