# Task 17: Digit Analysis
# Accept an integer and count total digits, even digits, odd digits, and zero digits.

num = int(input("Enter number: "))

temp = num
total_digits = 0
even_digits = 0
odd_digits = 0
zero_digits = 0

while temp > 0:
    digit = temp % 10
    total_digits += 1
    if digit == 0:
        zero_digits += 1
    elif digit % 2 == 0:
        even_digits += 1
    else:
        odd_digits += 1
    temp = temp // 10

print("Total digits:", total_digits)
print("Even digits:", even_digits)
print("Odd digits:", odd_digits)
print("Zero digits:", zero_digits)
