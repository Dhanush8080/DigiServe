# Task 23: Student Result Management
# Accept marks for multiple students in 5 subjects. Calculate total,
# percentage, grade, pass/fail, highest percentage, and average.

n = int(input("Enter number of students: "))

highest_percentage = 0
total_percentage = 0

i = 1
while i <= n:
    print("Student", i, ":")
    marks = input("Enter marks for 5 subjects separated by space: ").split()
    sub1 = float(marks[0])
    sub2 = float(marks[1])
    sub3 = float(marks[2])
    sub4 = float(marks[3])
    sub5 = float(marks[4])

    total = sub1 + sub2 + sub3 + sub4 + sub5
    percentage = (total / 500) * 100

    if percentage >= 90:
        grade = "A"
    elif percentage >= 75:
        grade = "B"
    elif percentage >= 60:
        grade = "C"
    elif percentage >= 40:
        grade = "D"
    else:
        grade = "F"

    if sub1 >= 40 and sub2 >= 40 and sub3 >= 40 and sub4 >= 40 and sub5 >= 40:
        result = "Pass"
    else:
        result = "Fail"

    print("Total:", total)
    print("Percentage:", percentage, "%")
    print("Grade:", grade)
    print("Result:", result)
    print()

    if percentage > highest_percentage:
        highest_percentage = percentage
    total_percentage += percentage

    i += 1

average_percentage = total_percentage / n
print("Highest percentage:", highest_percentage, "%")
print("Average percentage:", average_percentage, "%")
